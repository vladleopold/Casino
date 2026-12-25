# Slot Platform Foundation

Status: design and integration boundary only. This document does not enable real-money play or claim a provider integration is live.

## Non-negotiable trust boundaries

- The wallet ledger is authoritative for player funds. Every debit/credit is atomic, immutable, idempotent, and linked to a provider round or payment event.
- The platform must not generate, alter, or override outcomes for a third-party certified game. Playson game math, RNG, paytable, bonus triggers, and feature rules remain provider-controlled.
- Coin Strike: Hold and Win can be enabled only through a production Playson or authorized aggregator integration contract, credentials, approved operator configuration, and jurisdiction enablement. The public demo is presentation/test material, not a production game API.
- A configured RTP is a provider-approved game profile identifier, not an arbitrary percentage slider. The proposed 81% default is NOT activated for Coin Strike: do not offer it unless Playson/aggregator confirms an approved 81% profile and certification for the target jurisdiction. Admin changes must be allowlisted, versioned, audited, and effective only for new sessions/rounds as the provider permits.
- Buy Bonus, free spins, Hold & Win, jackpots, and other features must be provider-reported events/features. Never synthesize them or replay demo assets as a real-money game.
- Personal Privat24 P2P credentials, card PAN/CVV, SMS/OTP, browser automation, and personal-account scraping are out of scope. Bank imports are reconciliation evidence only; a payment is credited only after an authorized, independently verifiable payment event and matching policy.

## Target topology

1. **Vercel / Next.js** — player and admin UI only. It never decides outcomes or directly mutates balances.
2. **Cloudflare Worker API** — authenticated API gateway, rate limits, signed callbacks, request validation, and routing.
3. **Cloudflare Durable Object per game session** — serialized session commands, reconnect state, heartbeat, and recovery cursor. It is orchestration, not a replacement for the provider's RNG/RGS.
4. **PostgreSQL** — authoritative wallet ledger, deposits, withdrawals, game rounds, provider callbacks, idempotency keys, RTP-profile approvals, and append-only audit.
5. **Provider adapter** — a typed interface for launch URL/session creation, balance/debit/credit/rollback, round settlement, feature metadata, and provider callbacks. Coin Strike adapter stays disabled until official production documentation and credentials are supplied through secret storage.
6. **GitHub Actions Ubuntu** — CI, migration checks, unit/integration tests, dependency/security scans, and staging contract tests. It is not an always-on game server.
7. **Optional Google Cloud** — only if operational requirements justify a managed always-on service, regional failover, or dedicated database; no production dependency is assumed.

## Required provider adapter contract

- launchSession(player, game, approvedProfile, jurisdiction) returns a provider-issued session URL/token and immutable provider session id.
- debitBet(roundId, amount, idempotencyKey) reserves/debits stake once.
- creditWin(roundId, amount, idempotencyKey) credits a provider-confirmed win once.
- rollback(roundId, reason, idempotencyKey) compensates an unsettled/failed transaction once.
- recoverSession(providerSessionId, lastAcknowledgedEvent) resumes the provider session without replaying a settled spin.
- Provider callbacks must be authenticated (signature/mTLS as specified by provider), timestamp-checked, replay-protected, schema-validated, and durably recorded before acknowledgement.

Every money-moving command requires a unique idempotency key and a database uniqueness constraint. Duplicate callbacks return the original result; the same key with a different payload is rejected. Unknown outcomes are reconciled, never blindly retried.

## Reconnect and round recovery

- Persist session id, provider session id, last acknowledged event sequence, active round id, and ledger transaction references.
- On reconnect, authenticate the player, load durable state, ask the provider to recover the session, then replay only unacknowledged presentation events.
- A reconnect never creates a new spin, repeats a debit, or credits a win twice.
- If provider state and ledger state disagree, freeze the affected round and send it to reconciliation; do not guess.

## Admin controls

- gameId, provider, provider profile id, jurisdiction, currency, min/max stake, feature flags, effective time, approver, approval ticket, and configuration version are explicit fields.
- Admin cannot type an arbitrary RTP and cause the engine to alter outcomes. Admin can select only a provider-certified profile returned/approved for that operator and jurisdiction.
- Every profile change is dual-controlled, audited, and immutable in history. Existing sessions retain the profile required by the provider contract.
- 81% remains a requested business default, not an active game setting until a provider-certified profile is confirmed.

## Coin Strike scope

The public Playson description identifies the original Coin Strike: Hold and Win as a 3x3 game with 5 paylines, Hold & Win bonus, coin bonus symbols, Strike Bonus collection, and a Pile of Gold bonus-game trigger. The public page is not a complete paytable or integration specification. Exact symbol payouts, probabilities, jackpot rules, bonus-buy availability, free-spin rules, RTP variants, and callback semantics must come from Playson/aggregator's operator pack and contract. Do not reverse-engineer the demo or copy its proprietary math/artwork.

## Staging acceptance gates

- Provider sandbox contract tests for launch, bet, win, rollback, duplicate callback, invalid signature, out-of-order callback, timeout/unknown outcome, and reconnect.
- Ledger concurrency tests proving one debit/credit per idempotency key and atomic rollback on failure.
- Reconciliation tests for provider round totals versus wallet ledger.
- RNG certification and game-math evidence supplied by the provider; statistical tests alone do not certify a real-money game.
- Load tests for concurrent sessions, reconnect storms, p95/p99 latency, queue depth, and database contention.
- Security review: session fixation, CSRF, callback replay, rate limits, admin RBAC/MFA, secrets rotation, audit retention, and incident kill switch.
- No production switch until provider approval, bank/payment approval, legal/jurisdiction checks, and operational sign-off are recorded.

## Current implementation boundary

The existing PrivatBank statement-import path is review-only and requires manual super-admin matching. It is not a live payment gateway. The Ubuntu import agent does not log into a personal Privat24 account and does not initiate transfers. The existing PR remains draft; this foundation is a separate draft branch and must not be merged/deployed as a production gambling system.