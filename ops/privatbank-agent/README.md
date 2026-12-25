# SlotCity bank statement agent (Ubuntu)

This worker is deliberately **statement-import only**. It consumes CSV files
exported by an approved Privat24 for Business / AutoClient integration and
forwards incoming credit transactions to the SlotCity server using HMAC-SHA256.
It does not automate a Privat24 browser session, hold bank login credentials,
create payments, or approve withdrawals.

## Required server-side contract

Configure `SLOTCITY_BANK_INGEST_URL` to the events service endpoint and
`SLOTCITY_BANK_WEBHOOK_SECRET` to the same random secret configured by the
server. The current endpoint verifies HMAC-SHA256, validates each transaction, and
uses the immutable bank transaction ID for deduplication. Imports are review-only:
they never approve deposits or credit wallets. A super-admin must manually match
a bank event to one pending deposit; the server rechecks the amount, currency,
sender last four digits, and time window under row locks, then commits the ledger
credit, deposit approval, matched event, and append-only audit record atomically. Keep the service stopped
until the application build, database migration, signed staging replay, and bank
permission scope have all been verified.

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

`reconciliation.py` is a standalone reference classifier. The events service
implements the same conservative matching policy in its database transaction:
amount in minor units, currency, sender last four digits, and a 30-minute
time window. Exactly one pending request is required. Ambiguous and unmatched
transactions are retained for operator review. The endpoint deduplicates on the
bank's immutable transaction ID and commits the bank-event record, request
state transition, and ledger credit atomically. Duplicate deliveries cannot
credit a second time.
The sender's last four digits are a supporting signal, never proof by themselves.

Run the classifier tests with:
`python3 -m unittest discover -s ops/privatbank-agent -p 'test_*.py'`.
