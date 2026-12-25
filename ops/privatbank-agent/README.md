# SlotCity bank statement agent (Ubuntu)

This worker is deliberately **statement-import only**. It consumes CSV files
exported by an approved Privat24 for Business / AutoClient integration and
forwards incoming credit transactions to the SlotCity server using HMAC-SHA256.
It does not automate a Privat24 browser session, hold bank login credentials,
create payments, or approve withdrawals.

## Required server-side contract

Configure `SLOTCITY_BANK_INGEST_URL` to the authenticated server endpoint and
`SLOTCITY_BANK_WEBHOOK_SECRET` to the same random secret configured by the
server. The endpoint must verify the exact request-body HMAC, reject replayed
provider transaction IDs, validate the currency/amount/timestamp, and perform
matching and ledger updates in one database transaction. Until that endpoint
is deployed and tested, keep the service stopped.

Expected CSV columns (override source header names with `BANK_CSV_*` variables):
- `transaction_id`: immutable bank transaction identifier
- `amount`: decimal amount in major units (e.g. 125.50)
- `currency`: ISO currency code (default UAH)
- `sender_card` or `sender_last4`: sender card PAN (only last four digits are forwarded)
- `occurred_at`: ISO-8601 timestamp including timezone
- `direction`: incoming/credit or outgoing/debit
- `description`: optional bank memo

The worker never forwards the full sender card number. If the statement format
does not provide a stable transaction ID, the row is rejected rather than
risking duplicate credits.

## Ubuntu installation

1. Create a dedicated service account: `sudo useradd --system --home /var/lib/slotcity-bank-agent --shell /usr/sbin/nologin slotcity-bank`.
2. Install `agent.py` to `/opt/slotcity/privatbank-agent/`, owned by root and not writable by the service user.
3. Create inbox/archive directories under `/var/lib/slotcity-bank-agent/`, owned by `slotcity-bank` with mode 0700.
4. Create `/etc/slotcity/privatbank-agent.env` (root:root, mode 0600) with:
   - `SLOTCITY_BANK_INGEST_URL=https://YOUR_EVENTS_HOST/bank/statement/import`
   - `SLOTCITY_BANK_WEBHOOK_SECRET=<32+ random bytes>`
   - `BANK_STATEMENT_INBOX=/var/lib/slotcity-bank-agent/inbox`
   - `BANK_STATEMENT_ARCHIVE=/var/lib/slotcity-bank-agent/archive`
5. Install the systemd unit to `/etc/systemd/system/`, then run `systemctl daemon-reload`.
6. Test with a redacted sample statement in a staging environment before enabling the service.

Never place API tokens or real bank statements in Git. Keep the bank integration token in a root-only secret file or a secret manager. Do not run this service against production until the server-side signed ingestion endpoint, transaction deduplication, ledger atomicity, and bank permission scope have been verified.

## Bank connection

PrivatBank documents AutoClient API access under Privat24 for Business → Accounting and Reports → Integration (AutoClient) → API. Availability and payment permissions depend on the bank's customer type and agreement. Use only credentials issued for the business account and the API scope explicitly approved by the bank.

Reference: https://www.privatbank.com.ua/business/intehratsiya

## Reconciliation rules (classification only)

`reconciliation.py` contains a conservative, deterministic classifier used by
the next server-integration stage. A transaction is classified as a candidate
match only when amount (in minor units), currency, sender last four digits,
and transaction/request timestamps all match within a 30-minute window.
Exactly one candidate is required. Multiple candidates become `review`;
zero candidates become `unmatched`. Only pending deposit requests are eligible.

This helper does **not** approve a deposit, credit a wallet, or write to the
database. The production endpoint must still enforce a unique immutable bank
transaction ID, lock the deposit row, re-check its pending status, and commit
the bank-event record plus ledger credit in the same database transaction.
The sender's last four digits are a supporting signal, never proof by themselves.

Run the classifier tests with:
`python3 -m unittest discover -s ops/privatbank-agent -p 'test_*.py'`.
