import assert from "node:assert/strict";
import test from "node:test";

import { isServiceKeyAuthorized, normalizePaymentInstructions } from "./payment-settings.js";

test("normalizes merchant payment instructions and preserves public text", () => {
  const result = normalizePaymentInstructions({
    beneficiaryLabel: "  SlotCity LLC ",
    iban: " ua09 1234 5678 9012 3456 7890 1234 567 ",
    paymentLink: " https://pay.example/slotcity ",
    instructions: " Include your deposit reference. ",
    active: true
  });

  assert.deepEqual(result, {
    beneficiaryLabel: "SlotCity LLC",
    iban: "UA09123456789012345678901234567",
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
