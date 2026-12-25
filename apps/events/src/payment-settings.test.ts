import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { isServiceKeyAuthorized, normalizePaymentInstructions, verifyBankSignature, canManuallyMatchBankDeposit, buildBankStatementListQuery } from "./payment-settings.js";

test("normalizes merchant payment instructions and preserves public text", () => {
  const result = normalizePaymentInstructions({
    beneficiaryLabel: "  SlotCity LLC ",
    iban: " ua21 1234 5600 0000 0000 0000 0000 0 ",
    paymentLink: " https://pay.example/slotcity ",
    instructions: " Include your deposit reference. ",
    active: true
  });

  assert.deepEqual(result, {
    beneficiaryLabel: "SlotCity LLC",
    iban: "UA211234560000000000000000000",
    paymentLink: "https://pay.example/slotcity",
    instructions: "Include your deposit reference.",
    active: true
  });
});

test("rejects an invalid IBAN instead of publishing malformed recipient details", () => {
  assert.throws(() => normalizePaymentInstructions({
    beneficiaryLabel: "SlotCity",
    iban: "not-an-iban",
    instructions: "Use the reference.",
    active: true
  }), /invalid_iban/);
});

test("rejects a checksum-valid but non-Ukrainian-length IBAN", () => {
  assert.throws(() => normalizePaymentInstructions({
    beneficiaryLabel: "SlotCity",
    iban: "UA09123456789012345678901234567",
    instructions: "",
    active: true
  }), /invalid_iban/);
});

test("requires a beneficiary label and one usable payment destination", () => {
  assert.throws(() => normalizePaymentInstructions({
    beneficiaryLabel: " ",
    instructions: "",
    active: true
  }), /beneficiary_required/);

  assert.throws(() => normalizePaymentInstructions({
    beneficiaryLabel: "SlotCity",
    instructions: "Use the reference.",
    active: true
  }), /payment_destination_required/);
});

test("finance service access fails closed when the server key is missing", () => {
  assert.equal(isServiceKeyAuthorized(undefined, undefined), false);
  assert.equal(isServiceKeyAuthorized("server-secret", undefined), false);
  assert.equal(isServiceKeyAuthorized("server-secret", "wrong"), false);
  assert.equal(isServiceKeyAuthorized("server-secret", "server-secret"), true);
});

test("bank signature verifies the exact JSON.stringify body", () => {
  const secret = "staging-test-secret";
  const body = { transactions: [{ externalId: "tx-1", amountMinor: 10000, description: "Переказ" }] };
  const signature = createHmac("sha256", secret).update(JSON.stringify(body)).digest("hex");
  assert.equal(verifyBankSignature(secret, body, `sha256=${signature}`), true);
  assert.equal(verifyBankSignature(secret, { ...body, changed: true }, `sha256=${signature}`), false);
  assert.equal(verifyBankSignature(secret, body, "sha256=invalid"), false);
  assert.equal(verifyBankSignature(undefined, body, `sha256=${signature}`), false);
  assert.equal(verifyBankSignature(secret, null, `sha256=${signature}`), false);
});

test("manual bank matching requires amount, currency, sender last4 and the time window to agree", () => {
  const bankEvent = {
    amountMinor: 12500,
    currency: "UAH",
    senderLast4: "1234",
    occurredAt: "2026-12-25T08:00:00.000Z"
  };
  const deposit = {
    amount: 125,
    currency: "UAH",
    senderLast4: "1234",
    createdAt: "2026-12-25T08:10:00.000Z"
  };
  assert.equal(canManuallyMatchBankDeposit(bankEvent, deposit), true);
  assert.equal(canManuallyMatchBankDeposit(bankEvent, { ...deposit, amount: 126 }), false);
  assert.equal(canManuallyMatchBankDeposit(bankEvent, { ...deposit, currency: "USD" }), false);
  assert.equal(canManuallyMatchBankDeposit(bankEvent, { ...deposit, senderLast4: "9999" }), false);
  assert.equal(canManuallyMatchBankDeposit(bankEvent, { ...deposit, createdAt: "2026-12-25T08:31:00.000Z" }), false);
});

test("bank event list query binds status and limit as PostgreSQL parameters", () => {
  assert.deepEqual(buildBankStatementListQuery("review", 25), {
    sql: "WHERE status = $1 ORDER BY received_at DESC LIMIT $2",
    params: ["review", 25]
  });
  assert.deepEqual(buildBankStatementListQuery("all", 80), {
    sql: "ORDER BY received_at DESC LIMIT $1",
    params: [80]
  });
});

test("manual matching rejects currencies unsupported by the UAH wallet", () => {
  const bankEvent = {
    amountMinor: 12500,
    currency: "USD",
    senderLast4: "1234",
    occurredAt: "2026-12-25T08:00:00.000Z"
  };
  const deposit = {
    amount: 125,
    currency: "USD",
    senderLast4: "1234",
    createdAt: "2026-12-25T08:10:00.000Z"
  };
  assert.equal(canManuallyMatchBankDeposit(bankEvent, deposit), false);
});

test("manual matching rejects fractional UAH deposits because wallet amounts are integer UAH", () => {
  const bankEvent = {
    amountMinor: 12345,
    currency: "UAH",
    senderLast4: "1234",
    occurredAt: "2026-12-25T08:00:00.000Z"
  };
  const deposit = {
    amount: 123.45,
    currency: "UAH",
    senderLast4: "1234",
    createdAt: "2026-12-25T08:10:00.000Z"
  };
  assert.equal(canManuallyMatchBankDeposit(bankEvent, deposit), false);
});
