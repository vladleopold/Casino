#!/usr/bin/env python3
"""PrivatBank statement forwarder.

Reads CSV exports produced by the bank's approved AutoClient integration and
forwards normalized incoming transactions to SlotCity's signed ingestion API.
It never logs into Privat24, stores bank passwords, initiates transfers, or
changes player balances locally.
"""
from __future__ import annotations

import csv
import hashlib
import hmac
import json
import logging
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

LOG = logging.getLogger("slotcity-privatbank-agent")


def parse_amount(value: str) -> int:
    normalized = value.strip().replace(" ", "").replace(",", ".")
    try:
        amount = Decimal(normalized)
    except InvalidOperation as exc:
        raise ValueError("invalid_amount") from exc
    minor = amount * 100
    if minor != minor.to_integral_value() or minor <= 0:
        raise ValueError("amount_must_be_positive_with_two_decimals")
    return int(minor)


def normalize_datetime(value: str) -> str:
    raw = value.strip()
    parsed = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("bank_timestamp_must_include_timezone")
    return parsed.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def normalize_row(row: dict[str, str]) -> dict[str, Any]:
    # Map the approved AutoClient CSV export headers to these canonical keys
    # using BANK_CSV_* environment variables when bank export headers differ.
    get = lambda key: row.get(os.environ.get(f"BANK_CSV_{key.upper()}", key), "").strip()
    external_id = get("transaction_id")
    if not external_id:
        raise ValueError("missing_transaction_id")
    sender_pan = "".join(ch for ch in get("sender_card") if ch.isdigit())
    sender_last4 = sender_pan[-4:] if len(sender_pan) >= 4 else get("sender_last4")
    if len(sender_last4) != 4 or not sender_last4.isdigit():
        raise ValueError("missing_sender_last4")
    return {
        "externalId": external_id,
        "amountMinor": parse_amount(get("amount")),
        "currency": (get("currency") or "UAH").upper(),
        "senderLast4": sender_last4,
        "occurredAt": normalize_datetime(get("occurred_at")),
        "direction": (get("direction") or "credit").lower(),
        "description": get("description")[:240],
    }


def serialize_payload(payload: dict[str, Any]) -> bytes:
    """Serialize identically to JavaScript JSON.stringify for the supported JSON payload."""
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def signed_post(url: str, secret: str, payload: dict[str, Any], timeout: int = 20) -> dict[str, Any]:
    body = serialize_payload(payload)
    signature = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    request = urllib.request.Request(
        url,
        data=body,
        headers={
            "Content-Type": "application/json",
            "X-Slotcity-Signature": f"sha256={signature}",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.loads(response.read().decode("utf-8"))


def process_file(path: Path, endpoint: str, secret: str) -> None:
    with path.open("r", encoding=os.environ.get("BANK_CSV_ENCODING", "utf-8-sig"), newline="") as handle:
        reader = csv.DictReader(handle, delimiter=os.environ.get("BANK_CSV_DELIMITER", ","))
        transactions = []
        invalid_rows = 0
        direction_header = os.environ.get("BANK_CSV_DIRECTION", "direction")
        for line, row in enumerate(reader, start=2):
            direction = (row.get(direction_header, "credit") or "credit").strip().lower()
            if direction not in {"credit", "incoming", "in"}:
                continue
            try:
                transactions.append(normalize_row(row))
            except ValueError as exc:
                invalid_rows += 1
                LOG.warning("Invalid incoming row in %s line %s: %s", path.name, line, exc)
    if invalid_rows:
        raise ValueError("statement_contains_invalid_rows")
    if not transactions:
        return
    result = signed_post(endpoint, secret, {"transactions": transactions})
    LOG.info("Processed %s: accepted=%s matched=%s review=%s", path.name,
             result.get("accepted", 0), result.get("matched", 0), result.get("review", 0))


def main() -> None:
    endpoint = os.environ["SLOTCITY_BANK_INGEST_URL"]
    secret = os.environ["SLOTCITY_BANK_WEBHOOK_SECRET"]
    inbox = Path(os.environ.get("BANK_STATEMENT_INBOX", "/var/lib/slotcity-bank-agent/inbox"))
    archive = Path(os.environ.get("BANK_STATEMENT_ARCHIVE", "/var/lib/slotcity-bank-agent/archive"))
    poll_seconds = max(10, int(os.environ.get("POLL_SECONDS", "30")))
    inbox.mkdir(parents=True, exist_ok=True)
    archive.mkdir(parents=True, exist_ok=True)
    LOG.info("Statement watcher started; no browser login or payout execution enabled.")
    while True:
        for path in sorted(inbox.glob("*.csv")):
            try:
                process_file(path, endpoint, secret)
                path.replace(archive / path.name)
            except (OSError, urllib.error.URLError, TimeoutError, ValueError) as exc:
                LOG.exception("Could not process %s: %s", path.name, exc)
        time.sleep(poll_seconds)


if __name__ == "__main__":
    logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"))
    main()
