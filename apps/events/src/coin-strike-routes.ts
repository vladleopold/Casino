import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";

import {
  getCoinStrikeSandboxAdminStats,
  getCoinStrikeSandboxProfile,
  getCoinStrikeSandboxRtpConfig,
  playCoinStrikeSandboxRound,
  updateCoinStrikeSandboxRtpConfig
} from "./coin-strike-sandbox.js";
import {
  COIN_STRIKE_SANDBOX_RTP_MAX_BPS,
  COIN_STRIKE_SANDBOX_RTP_MIN_BPS,
  COIN_STRIKE_SANDBOX_MAX_STAKE
} from "./coin-strike-engine.js";

const profileQuerySchema = z.object({
  userId: z.string().min(1).max(128)
});

const roundSchema = z.object({
  userId: z.string().min(1).max(128),
  stake: z.number().int().min(1).max(COIN_STRIKE_SANDBOX_MAX_STAKE),
  idempotencyKey: z.string().min(16).max(128)
});

const rtpUpdateSchema = z.object({
  rtpBps: z.number().int()
    .min(COIN_STRIKE_SANDBOX_RTP_MIN_BPS)
    .max(COIN_STRIKE_SANDBOX_RTP_MAX_BPS),
  updatedBy: z.string().min(1).max(128)
});

function hasPrivateServiceAccess(headers: Record<string, unknown>) {
  const expected = process.env.AUTH_SERVICE_API_KEY?.trim();
  return Boolean(expected) && headers["x-auth-service-key"] === expected;
}

function sendGameError(reply: { code: (statusCode: number) => { send: (payload: unknown) => unknown } }, error: unknown) {
  const message = error instanceof Error ? error.message : "coin_strike_request_failed";
  const statusCode =
    message === "user_not_found" ? 404 :
    message === "insufficient_sandbox_credits" || message === "idempotency_conflict" ? 409 :
    message === "invalid_stake" || message === "invalid_rtp" ||
    message === "invalid_idempotency_key" ? 400 : 503;

  return reply.code(statusCode).send({
    error: message,
    message: message === "insufficient_sandbox_credits"
      ? "Недостатньо тестових кредитів."
      : message === "idempotency_conflict"
        ? "Ключ повторного запиту вже використано для іншої ставки."
        : "Не вдалося виконати запит Coin Strike Sandbox."
  });
}

const coinStrikeRoutes: FastifyPluginAsync = async (app) => {
  app.get("/auth/games/coin-strike/sandbox", async (request, reply) => {
    if (!hasPrivateServiceAccess(request.headers)) {
      return reply.code(401).send({ error: "unauthorized" });
    }

    const parsed = profileQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_payload" });
    }

    try {
      const profile = await getCoinStrikeSandboxProfile(parsed.data.userId);
      return reply.send({ profile });
    } catch (error) {
      return sendGameError(reply, error);
    }
  });

  app.post("/auth/games/coin-strike/sandbox/round", async (request, reply) => {
    if (!hasPrivateServiceAccess(request.headers)) {
      return reply.code(401).send({ error: "unauthorized" });
    }

    const parsed = roundSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "invalid_payload",
        details: parsed.error.flatten()
      });
    }

    try {
      const result = await playCoinStrikeSandboxRound(parsed.data);
      return reply.send(result);
    } catch (error) {
      return sendGameError(reply, error);
    }
  });

  app.get("/auth/games/coin-strike/rtp", async (request, reply) => {
    if (!hasPrivateServiceAccess(request.headers)) {
      return reply.code(401).send({ error: "unauthorized" });
    }

    try {
      const [config, stats] = await Promise.all([
        getCoinStrikeSandboxRtpConfig(),
        getCoinStrikeSandboxAdminStats()
      ]);
      return reply.send({ config, stats });
    } catch (error) {
      return sendGameError(reply, error);
    }
  });

  app.patch("/auth/games/coin-strike/rtp", async (request, reply) => {
    if (!hasPrivateServiceAccess(request.headers)) {
      return reply.code(401).send({ error: "unauthorized" });
    }

    const parsed = rtpUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: "invalid_payload",
        details: parsed.error.flatten()
      });
    }

    try {
      const config = await updateCoinStrikeSandboxRtpConfig(parsed.data);
      return reply.send({ config });
    } catch (error) {
      return sendGameError(reply, error);
    }
  });
};

export default coinStrikeRoutes;
