"""Conservative matching of incoming bank credits to pending deposits.

This module classifies transactions only. It never posts ledger entries or
changes balances; the server must re-check status and bank transaction
idempotency inside one database transaction before crediting a wallet.
"""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any


def _timestamp(value: str) -> datetime:
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("timestamp_must_include_timezone")
    return parsed


def classify_transaction(
    transaction: dict[str, Any],
    candidates: list[dict[str, Any]],
    *,
    window_minutes: int = 30,
) -> dict[str, Any]:
    """Return matched only for exactly one strict candidate; otherwise review/unmatched."""
    if window_minutes < 0:
        raise ValueError("window_minutes_must_be_nonnegative")

    amount = transaction.get("amountMinor")
    currency = str(transaction.get("currency", "")).upper()
    last4 = str(transaction.get("senderLast4", ""))
    occurred_at = _timestamp(str(transaction.get("occurredAt", "")))

    if not isinstance(amount, int) or amount <= 0:
        raise ValueError("invalid_transaction_amount")
    if not currency or len(last4) != 4 or not last4.isdigit():
        raise ValueError("invalid_transaction_identity")

    window = timedelta(minutes=window_minutes)
    matches = []
    for candidate in candidates:
        if candidate.get("status", "pending") != "pending":
            continue
        if candidate.get("amountMinor") != amount:
            continue
        if str(candidate.get("currency", "")).upper() != currency:
            continue
        if candidate.get("senderLast4") != last4:
            continue
        created_at = _timestamp(str(candidate.get("createdAt", "")))
        if abs(occurred_at - created_at) <= window:
            matches.append(candidate)

    if len(matches) == 1:
        return {"status": "matched", "depositId": matches[0]["depositId"]}
    if len(matches) > 1:
        return {"status": "review", "candidateDepositIds": [
            item["depositId"] for item in matches
        ]}
    return {"status": "unmatched", "candidateDepositIds": []}
