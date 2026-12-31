import { randomInt } from "node:crypto";

export const COIN_STRIKE_SANDBOX_RTP_MIN_BPS = 8_500;
export const COIN_STRIKE_SANDBOX_RTP_MAX_BPS = 10_000;
export const COIN_STRIKE_SANDBOX_RANDOM_RANGE = 20_000;
export const COIN_STRIKE_SANDBOX_MIN_STAKE = 1;
export const COIN_STRIKE_SANDBOX_MAX_STAKE = 500;

export interface CoinStrikeSandboxOutcome {
  isWin: boolean;
  payoutCredits: number;
  netCredits: number;
  theoreticalReturnBps: number;
  winProbabilityBps: number;
}

export function createCoinStrikeSandboxOutcome(input: {
  stake: number;
  rtpBps: number;
  randomSample?: number;
}): CoinStrikeSandboxOutcome {
  const { stake, rtpBps } = input;
  const randomSample = input.randomSample ?? randomInt(COIN_STRIKE_SANDBOX_RANDOM_RANGE);

  if (
    !Number.isSafeInteger(stake) ||
    stake < COIN_STRIKE_SANDBOX_MIN_STAKE ||
    stake > COIN_STRIKE_SANDBOX_MAX_STAKE
  ) {
    throw new Error("invalid_stake");
  }

  if (
    !Number.isSafeInteger(rtpBps) ||
    rtpBps < COIN_STRIKE_SANDBOX_RTP_MIN_BPS ||
    rtpBps > COIN_STRIKE_SANDBOX_RTP_MAX_BPS
  ) {
    throw new Error("invalid_rtp");
  }

  if (
    !Number.isSafeInteger(randomSample) ||
    randomSample < 0 ||
    randomSample >= COIN_STRIKE_SANDBOX_RANDOM_RANGE
  ) {
    throw new Error("invalid_random_sample");
  }

  // Sandbox model: a winning round returns 2x the stake; otherwise it returns 0.
  // A 20,000-value sample space makes the expected gross return exactly rtpBps / 10,000.
  const isWin = randomSample < rtpBps;
  const payoutCredits = isWin ? stake * 2 : 0;

  return {
    isWin,
    payoutCredits,
    netCredits: payoutCredits - stake,
    theoreticalReturnBps: rtpBps,
    winProbabilityBps: rtpBps / 2
  };
}
