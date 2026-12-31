import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createCoinStrikeSandboxOutcome } from "./coin-strike-engine.js";

describe("createCoinStrikeSandboxOutcome", () => {
  it("uses a server-supplied sample against the configured RTP threshold", () => {
    const win = createCoinStrikeSandboxOutcome({
      stake: 25,
      rtpBps: 9_600,
      randomSample: 9_599
    });
    const loss = createCoinStrikeSandboxOutcome({
      stake: 25,
      rtpBps: 9_600,
      randomSample: 9_600
    });

    assert.equal(win.isWin, true);
    assert.equal(win.payoutCredits, 50);
    assert.equal(win.netCredits, 25);
    assert.equal(loss.isWin, false);
    assert.equal(loss.payoutCredits, 0);
    assert.equal(loss.netCredits, -25);
  });

  it("keeps theoretical return equal to the configured RTP", () => {
    const outcome = createCoinStrikeSandboxOutcome({
      stake: 100,
      rtpBps: 9_600,
      randomSample: 19_999
    });

    assert.equal(outcome.theoreticalReturnBps, 9_600);
    assert.equal(outcome.winProbabilityBps, 4_800);
  });

  it("rejects non-integer, zero, and excessive stakes", () => {
    for (const stake of [0, -1, 1.5, 501]) {
      assert.throws(
        () =>
          createCoinStrikeSandboxOutcome({
            stake,
            rtpBps: 9_600,
            randomSample: 0
          }),
        /invalid_stake/
      );
    }
  });

  it("rejects RTP values outside the sandbox range", () => {
    for (const rtpBps of [8_499, 10_001, 9_600.5]) {
      assert.throws(
        () =>
          createCoinStrikeSandboxOutcome({
            stake: 10,
            rtpBps,
            randomSample: 0
          }),
        /invalid_rtp/
      );
    }
  });

  it("rejects random samples outside the secure generator range", () => {
    for (const randomSample of [-1, 20_000, 1.5]) {
      assert.throws(
        () =>
          createCoinStrikeSandboxOutcome({
            stake: 10,
            rtpBps: 9_600,
            randomSample
          }),
        /invalid_random_sample/
      );
    }
  });
});
