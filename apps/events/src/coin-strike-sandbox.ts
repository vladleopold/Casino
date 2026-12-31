import { randomUUID } from "node:crypto";
import type { PoolClient, QueryResultRow } from "pg";

import { ensureStorefrontAuthSchema, getStorefrontAuthPool, getStorefrontUserById } from "./storefront-auth.js";
import {
  createCoinStrikeSandboxOutcome,
  COIN_STRIKE_SANDBOX_RTP_MAX_BPS,
  COIN_STRIKE_SANDBOX_RTP_MIN_BPS,
  COIN_STRIKE_SANDBOX_MAX_STAKE
} from "./coin-strike-engine.js";

const GAME_ID = "coin-strike";
const INITIAL_SANDBOX_CREDITS = 10_000;
const DEFAULT_RTP_BPS = 9_600;
const MAX_RECENT_ROUNDS = 25;

declare global {
  // eslint-disable-next-line no-var
  var __slotcityCoinStrikeSandboxSchemaInit: Promise<void> | undefined;
}

interface ConfigRow extends QueryResultRow {
  game_id: string;
  rtp_bps: number;
  updated_by: string;
  updated_at: Date;
}

interface WalletRow extends QueryResultRow {
  user_id: string;
  credits: number;
  created_at: Date;
  updated_at: Date;
}

interface RoundRow extends QueryResultRow {
  round_id: string;
  user_id: string;
  idempotency_key: string;
  stake_credits: number;
  payout_credits: number;
  net_credits: number;
  is_win: boolean;
  rtp_bps: number;
  credits_before: number;
  credits_after: number;
  created_at: Date;
}

export interface CoinStrikeSandboxRtpConfig {
  gameId: typeof GAME_ID;
  mode: "sandbox";
  rtpBps: number;
  updatedBy: string;
  updatedAt: string;
}

export interface CoinStrikeSandboxRound {
  roundId: string;
  stakeCredits: number;
  payoutCredits: number;
  netCredits: number;
  isWin: boolean;
  rtpBps: number;
  creditsBefore: number;
  creditsAfter: number;
  createdAt: string;
}

export interface CoinStrikeSandboxProfile {
  gameId: typeof GAME_ID;
  mode: "sandbox";
  credits: number;
  initialCredits: number;
  config: CoinStrikeSandboxRtpConfig;
  stats: {
    rounds: number;
    wageredCredits: number;
    returnedCredits: number;
    actualRtpBps: number | null;
  };
  recentRounds: CoinStrikeSandboxRound[];
}

function toIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapConfig(row: ConfigRow): CoinStrikeSandboxRtpConfig {
  return {
    gameId: GAME_ID,
    mode: "sandbox",
    rtpBps: Number(row.rtp_bps),
    updatedBy: row.updated_by,
    updatedAt: toIso(row.updated_at)
  };
}

function mapRound(row: RoundRow): CoinStrikeSandboxRound {
  return {
    roundId: row.round_id,
    stakeCredits: Number(row.stake_credits),
    payoutCredits: Number(row.payout_credits),
    netCredits: Number(row.net_credits),
    isWin: Boolean(row.is_win),
    rtpBps: Number(row.rtp_bps),
    creditsBefore: Number(row.credits_before),
    creditsAfter: Number(row.credits_after),
    createdAt: toIso(row.created_at)
  };
}

async function ensureCoinStrikeSandboxSchema() {
  await ensureStorefrontAuthSchema();

  if (!globalThis.__slotcityCoinStrikeSandboxSchemaInit) {
    globalThis.__slotcityCoinStrikeSandboxSchemaInit = (async () => {
      const pool = getStorefrontAuthPool();

      await pool.query(`
        CREATE TABLE IF NOT EXISTS coin_strike_sandbox_config (
          game_id TEXT PRIMARY KEY,
          rtp_bps INTEGER NOT NULL
            CHECK (rtp_bps >= ${COIN_STRIKE_SANDBOX_RTP_MIN_BPS}
              AND rtp_bps <= ${COIN_STRIKE_SANDBOX_RTP_MAX_BPS}),
          updated_by TEXT NOT NULL DEFAULT 'system',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await pool.query(
        `
          INSERT INTO coin_strike_sandbox_config (game_id, rtp_bps, updated_by)
          VALUES ($1, $2, 'system')
          ON CONFLICT (game_id) DO NOTHING
        `,
        [GAME_ID, DEFAULT_RTP_BPS]
      );

      await pool.query(`
        CREATE TABLE IF NOT EXISTS coin_strike_sandbox_wallets (
          user_id TEXT PRIMARY KEY
            REFERENCES storefront_auth_users (user_id) ON DELETE CASCADE,
          credits BIGINT NOT NULL DEFAULT ${INITIAL_SANDBOX_CREDITS}
            CHECK (credits >= 0),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS coin_strike_sandbox_rounds (
          round_id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL
            REFERENCES storefront_auth_users (user_id) ON DELETE CASCADE,
          idempotency_key TEXT NOT NULL,
          stake_credits INTEGER NOT NULL CHECK (stake_credits BETWEEN 1 AND ${COIN_STRIKE_SANDBOX_MAX_STAKE}),
          payout_credits INTEGER NOT NULL CHECK (payout_credits >= 0),
          net_credits INTEGER NOT NULL,
          is_win BOOLEAN NOT NULL,
          rtp_bps INTEGER NOT NULL CHECK (rtp_bps BETWEEN
            ${COIN_STRIKE_SANDBOX_RTP_MIN_BPS} AND ${COIN_STRIKE_SANDBOX_RTP_MAX_BPS}),
          credits_before BIGINT NOT NULL,
          credits_after BIGINT NOT NULL CHECK (credits_after >= 0),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (user_id, idempotency_key)
        );
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS coin_strike_sandbox_rounds_user_created_idx
          ON coin_strike_sandbox_rounds (user_id, created_at DESC);
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS coin_strike_sandbox_rtp_audit (
          audit_id BIGSERIAL PRIMARY KEY,
          game_id TEXT NOT NULL,
          previous_rtp_bps INTEGER NOT NULL,
          next_rtp_bps INTEGER NOT NULL,
          updated_by TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })();
  }

  await globalThis.__slotcityCoinStrikeSandboxSchemaInit;
}

async function ensureSandboxWallet(userId: string) {
  const pool = getStorefrontAuthPool();
  await pool.query(
    `
      INSERT INTO coin_strike_sandbox_wallets (user_id, credits)
      VALUES ($1, $2)
      ON CONFLICT (user_id) DO NOTHING
    `,
    [userId, INITIAL_SANDBOX_CREDITS]
  );
}

async function readCurrentConfig(client?: PoolClient) {
  const executor = client ?? getStorefrontAuthPool();
  const result = await executor.query<ConfigRow>(
    `
      SELECT game_id, rtp_bps, updated_by, updated_at
      FROM coin_strike_sandbox_config
      WHERE game_id = $1
      LIMIT 1
      ${client ? "FOR SHARE" : ""}
    `,
    [GAME_ID]
  );

  if (!result.rows[0]) {
    throw new Error("coin_strike_rtp_config_missing");
  }

  return mapConfig(result.rows[0]);
}

export async function getCoinStrikeSandboxRtpConfig() {
  await ensureCoinStrikeSandboxSchema();
  return readCurrentConfig();
}

export async function getCoinStrikeSandboxAdminStats() {
  await ensureCoinStrikeSandboxSchema();
  const pool = getStorefrontAuthPool();
  const result = await pool.query<{
    rounds: string;
    wagered_credits: string;
    returned_credits: string;
  }>(
    `
      SELECT
        COUNT(*)::text AS rounds,
        COALESCE(SUM(stake_credits), 0)::text AS wagered_credits,
        COALESCE(SUM(payout_credits), 0)::text AS returned_credits
      FROM coin_strike_sandbox_rounds
    `
  );
  const row = result.rows[0];

  const rounds = Number(row?.rounds) || 0;
  const wageredCredits = Number(row?.wagered_credits) || 0;
  const returnedCredits = Number(row?.returned_credits) || 0;

  return {
    rounds,
    wageredCredits,
    returnedCredits,
    actualRtpBps: wageredCredits > 0
      ? Math.round((returnedCredits / wageredCredits) * 10_000)
      : null
  };
}

export async function updateCoinStrikeSandboxRtpConfig(input: {
  rtpBps: number;
  updatedBy: string;
}) {
  if (
    !Number.isSafeInteger(input.rtpBps) ||
    input.rtpBps < COIN_STRIKE_SANDBOX_RTP_MIN_BPS ||
    input.rtpBps > COIN_STRIKE_SANDBOX_RTP_MAX_BPS
  ) {
    throw new Error("invalid_rtp");
  }

  const updatedBy = input.updatedBy.trim().slice(0, 128);
  if (!updatedBy) {
    throw new Error("invalid_updated_by");
  }

  await ensureCoinStrikeSandboxSchema();
  const pool = getStorefrontAuthPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const current = await client.query<ConfigRow>(
      `
        SELECT game_id, rtp_bps, updated_by, updated_at
        FROM coin_strike_sandbox_config
        WHERE game_id = $1
        FOR UPDATE
      `,
      [GAME_ID]
    );

    if (!current.rows[0]) {
      throw new Error("coin_strike_rtp_config_missing");
    }

    const previousRtpBps = Number(current.rows[0].rtp_bps);
    const result = await client.query<ConfigRow>(
      `
        UPDATE coin_strike_sandbox_config
        SET rtp_bps = $2, updated_by = $3, updated_at = NOW()
        WHERE game_id = $1
        RETURNING game_id, rtp_bps, updated_by, updated_at
      `,
      [GAME_ID, input.rtpBps, updatedBy]
    );

    await client.query(
      `
        INSERT INTO coin_strike_sandbox_rtp_audit (
          game_id, previous_rtp_bps, next_rtp_bps, updated_by
        )
        VALUES ($1, $2, $3, $4)
      `,
      [GAME_ID, previousRtpBps, input.rtpBps, updatedBy]
    );

    await client.query("COMMIT");
    return mapConfig(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function getCoinStrikeSandboxProfile(userId: string): Promise<CoinStrikeSandboxProfile> {
  await ensureCoinStrikeSandboxSchema();

  const user = await getStorefrontUserById(userId);
  if (!user) {
    throw new Error("user_not_found");
  }

  await ensureSandboxWallet(userId);
  const pool = getStorefrontAuthPool();
  const [walletResult, config, statsResult, roundsResult] = await Promise.all([
    pool.query<WalletRow>(
      `
        SELECT user_id, credits, created_at, updated_at
        FROM coin_strike_sandbox_wallets
        WHERE user_id = $1
        LIMIT 1
      `,
      [userId]
    ),
    readCurrentConfig(),
    pool.query<{
      rounds: string;
      wagered_credits: string;
      returned_credits: string;
    }>(
      `
        SELECT
          COUNT(*)::text AS rounds,
          COALESCE(SUM(stake_credits), 0)::text AS wagered_credits,
          COALESCE(SUM(payout_credits), 0)::text AS returned_credits
        FROM coin_strike_sandbox_rounds
        WHERE user_id = $1
      `,
      [userId]
    ),
    pool.query<RoundRow>(
      `
        SELECT *
        FROM coin_strike_sandbox_rounds
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT $2
      `,
      [userId, MAX_RECENT_ROUNDS]
    )
  ]);

  const wallet = walletResult.rows[0];
  if (!wallet) {
    throw new Error("sandbox_wallet_not_found");
  }

  const stat = statsResult.rows[0];
  const wageredCredits = Number(stat?.wagered_credits) || 0;
  const returnedCredits = Number(stat?.returned_credits) || 0;

  return {
    gameId: GAME_ID,
    mode: "sandbox",
    credits: Number(wallet.credits) || 0,
    initialCredits: INITIAL_SANDBOX_CREDITS,
    config,
    stats: {
      rounds: Number(stat?.rounds) || 0,
      wageredCredits,
      returnedCredits,
      actualRtpBps: wageredCredits > 0
        ? Math.round((returnedCredits / wageredCredits) * 10_000)
        : null
    },
    recentRounds: roundsResult.rows.map(mapRound)
  };
}

export async function playCoinStrikeSandboxRound(input: {
  userId: string;
  stake: number;
  idempotencyKey: string;
}) {
  if (
    !Number.isSafeInteger(input.stake) ||
    input.stake < 1 ||
    input.stake > COIN_STRIKE_SANDBOX_MAX_STAKE
  ) {
    throw new Error("invalid_stake");
  }

  const idempotencyKey = input.idempotencyKey.trim();
  if (idempotencyKey.length < 16 || idempotencyKey.length > 128) {
    throw new Error("invalid_idempotency_key");
  }

  await ensureCoinStrikeSandboxSchema();
  const user = await getStorefrontUserById(input.userId);
  if (!user) {
    throw new Error("user_not_found");
  }

  await ensureSandboxWallet(input.userId);
  const pool = getStorefrontAuthPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const walletResult = await client.query<WalletRow>(
      `
        SELECT user_id, credits, created_at, updated_at
        FROM coin_strike_sandbox_wallets
        WHERE user_id = $1
        FOR UPDATE
      `,
      [input.userId]
    );
    const wallet = walletResult.rows[0];
    if (!wallet) {
      throw new Error("sandbox_wallet_not_found");
    }

    const existing = await client.query<RoundRow>(
      `
        SELECT *
        FROM coin_strike_sandbox_rounds
        WHERE user_id = $1 AND idempotency_key = $2
        LIMIT 1
      `,
      [input.userId, idempotencyKey]
    );

    if (existing.rows[0]) {
      if (Number(existing.rows[0].stake_credits) !== input.stake) {
        throw new Error("idempotency_conflict");
      }

      await client.query("COMMIT");
      return {
        round: mapRound(existing.rows[0]),
        credits: Number(wallet.credits) || 0,
        replayed: true
      };
    }

    const config = await readCurrentConfig(client);
    const creditsBefore = Number(wallet.credits) || 0;

    if (creditsBefore < input.stake) {
      throw new Error("insufficient_sandbox_credits");
    }

    const outcome = createCoinStrikeSandboxOutcome({
      stake: input.stake,
      rtpBps: config.rtpBps
    });
    const creditsAfter = creditsBefore + outcome.netCredits;
    const roundId = randomUUID();

    const updatedWallet = await client.query<WalletRow>(
      `
        UPDATE coin_strike_sandbox_wallets
        SET credits = $2, updated_at = NOW()
        WHERE user_id = $1
        RETURNING user_id, credits, created_at, updated_at
      `,
      [input.userId, creditsAfter]
    );

    const inserted = await client.query<RoundRow>(
      `
        INSERT INTO coin_strike_sandbox_rounds (
          round_id, user_id, idempotency_key, stake_credits, payout_credits,
          net_credits, is_win, rtp_bps, credits_before, credits_after
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `,
      [
        roundId,
        input.userId,
        idempotencyKey,
        input.stake,
        outcome.payoutCredits,
        outcome.netCredits,
        outcome.isWin,
        config.rtpBps,
        creditsBefore,
        creditsAfter
      ]
    );

    await client.query("COMMIT");
    return {
      round: mapRound(inserted.rows[0]),
      credits: Number(updatedWallet.rows[0]?.credits) || creditsAfter,
      replayed: false
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
