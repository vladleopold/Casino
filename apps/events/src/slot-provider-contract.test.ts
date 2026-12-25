import test from "node:test";
import assert from "node:assert/strict";
import {
  isNextProviderSequence,
  parseProviderCallback,
  providerEventIdempotencyKey
} from "./slot-provider-contract.js";

const settled = {
  type: "round.settled",
  providerId: "playson",
  eventId: "evt-100",
  sessionId: "session-1",
  roundId: "round-1",
  sequence: 1,
  occurredAt: "2026-12-25T10:00:00.000Z",
  currency: "UAH",
  stakeMinor: 1000,
  winMinor: 2500,
  profileId: "provider-certified-profile-id"
};

test("accepts a well-formed provider settlement without recalculating its outcome", () => {
  const result = parseProviderCallback(settled);
  assert.equal(result.status, "accepted");
  if (result.status === "accepted") {
    assert.equal(result.callback.type, "round.settled");
    assert.equal(result.callback.type === "round.settled" ? result.callback.winMinor : -1, 2500);
  }
});

test("rejects negative payouts and malformed currency", () => {
  const negative = parseProviderCallback({ ...settled, winMinor: -1 });
  const currency = parseProviderCallback({ ...settled, currency: "uah" });
  assert.equal(negative.status, "rejected");
  assert.equal(currency.status, "rejected");
});

test("rejects unexpected fields instead of silently accepting client-supplied outcome data", () => {
  const result = parseProviderCallback({ ...settled, outcomeOverride: true });
  assert.equal(result.status, "rejected");
});

test("builds a stable event key across retries", () => {
  const first = providerEventIdempotencyKey("playson", "evt-100");
  const retry = providerEventIdempotencyKey("playson", "evt-100");
  assert.equal(first, retry);
  assert.notEqual(first, providerEventIdempotencyKey("playson", "evt-101"));
});

test("requires contiguous provider sequence progression", () => {
  assert.equal(isNextProviderSequence(0, 1), true);
  assert.equal(isNextProviderSequence(1, 1), false);
  assert.equal(isNextProviderSequence(1, 3), false);
  assert.equal(isNextProviderSequence(-1, 0), false);
});
