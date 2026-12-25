# SlotCity wallet and bank operations

## Scope and deployment gate

This repository already contains a UAH integer balance, a transactional balance
ledger, deposit requests, a finance-admin allowlist and operator dashboards.
The bank-operations extension must reuse that ledger. It must not create a
second balance store.

No real-money transfer or automatic balance credit is enabled by this document
or by the Ubuntu statement forwarder alone. Production activation requires:
- written confirmation from PrivatBank that the business account and gaming
  merchant activity may use the selected API/payment flow;
- a documented bank API contract and credentials issued for the business;
- server-side idempotency, statement signature verification, atomic ledger
  writes, reconciliation and audit tests;
- independent legal/AML/age/geographic eligibility controls where applicable;
- staging verification and an authorized production rollout.

## Player experience

- Wallet menu shows available balance, pending withdrawal reserve and history.
- Deposit page displays centrally configured merchant payment instructions.
- Each deposit request records expected amount, currency, player ID, optional
  sender-card last four digits and a unique request reference.
- Last four digits are a supporting match signal only. They are not proof of
  payment and never authorize a credit by themselves.
- If more than one deposit request matches a bank transaction, or amount,
  currency, sender suffix or time window differs, the transaction enters manual
  review. One bank transaction may credit at most one request.

## Withdrawal lifecycle

1. Player submits amount and a provider-issued recipient token (never raw PAN).
2. Available funds are reserved in a single database transaction.
3. An authorized operator reviews the request and the eligibility checks.
4. A bank/provider adapter creates the transfer using its official API and
   records the bank's immutable transfer ID.
5. The system marks the request paid only after a verified bank status confirms
   settlement. Rejection/cancellation releases the reserved amount exactly once.

The UI must never collect or store full card PAN or CVV. Use a PCI-compliant
provider tokenization/hosted component for card destinations. An IBAN may be
collected only with a documented lawful basis, access controls, retention policy
and encryption at rest.

## Shared payment details

The events service stores one active merchant destination for all players.
The super-admin settings panel accepts a beneficiary label and either a
checksum-validated IBAN or an HTTPS payment link, plus player-facing
instructions. Each settings change is recorded in
`storefront_payment_settings_audit`. Writes require the configured
server-to-server key and an active `super_admin` identity; a missing service
key fails closed. Player reads expose only active public instructions.

The player deposit flow requests these instructions before allowing submission
and requires the sender's last four digits. It does not collect a full card
number, expiry date, CVV, bank password, or Privat24 login.

The admin configuration should store a merchant IBAN/account alias, beneficiary
label, public instructions and an optional masked card suffix. Do not store or
publish an unencrypted full payment card number. Prefer a bank-generated payment
link or invoice with a unique reference.

## Reconciliation

A bank transaction is keyed by the bank's immutable external transaction ID.
The ingestion endpoint verifies HMAC authentication, rejects duplicate IDs,
normalizes amount to integer minor units, and matches on amount, currency,
sender last four, and bounded time window. A unique match may be credited once;
zero or multiple matches are queued for review. Store the bank transaction ID
and a redacted metadata snapshot in the audit record.
The super-admin dashboard exposes a filtered bank-event queue for received,
matched, review, and unmatched statuses. The queue is read-only at this stage:
ambiguous and unmatched events are not credited automatically.


## AI operations agent

The Ubuntu agent may monitor health, import statement files, identify duplicate
or unmatched transactions, alert on anomalies, and prepare reconciliation
reports. It may not autonomously approve payouts, bypass limits, or access a
personal Privat24 account. Outgoing transfers require the bank's approved API
and explicit operator authorization (or a separately approved dual-control
policy).

## Automated tests

Run the events unit tests and compile check from the repository root:

- `corepack pnpm --filter events test`
- `corepack pnpm --filter events build`
- `python3 -m unittest discover -s ops/privatbank-agent -p 'test_*.py'`

The Platform CI workflow runs web typecheck/build, events build/tests, and the Python statement-agent tests.


## Manual reconciliation mode

Bank statement imports are review-only: importing a transaction never approves a deposit and never credits a wallet. Each incoming event is placed in the review queue. A super-admin must select the pending deposit and explicitly confirm it after checking the bank-side transaction.

The server rechecks the immutable bank transaction ID, pending deposit state, exact amount in minor units, currency, sender card last four digits, and the 30-minute time window inside one database transaction. The event lock and deposit lock prevent concurrent double approval. A successful manual match writes the existing wallet ledger entry and an append-only reconciliation audit row in the same transaction. Repeated or already-resolved events are rejected. Any field mismatch remains unresolved and must be investigated; there is no override button.

Do not treat card last-four digits as proof of payment. Confirm the actual bank statement entry in the authorized business banking channel before using the manual confirmation action. No personal Privat24 login automation or payout execution is part of this workflow.
