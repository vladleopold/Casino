import { z } from "zod";

/**
 * Provider-owned game outcomes are accepted as signed, authenticated callbacks.
 * This module validates their shape only; it never generates or changes outcomes.
 */
const positiveInteger = z.number().int().nonnegative().safe();

export const providerCallbackSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("round.settled"),
    providerId: z.string().min(1).max(80),
    eventId: z.string().min(1).max(160),
    sessionId: z.string().min(1).max(160),
    roundId: z.string().min(1).max(160),
    sequence: z.number().int().positive().safe(),
    occurredAt: z.string().datetime(),
    currency: z.string().regex(/^[A-Z]{3}$/),
    stakeMinor: z.number().int().positive().safe(),
    winMinor: positiveInteger,
    profileId: z.string().min(1).max(120)
  }).strict(),
  z.object({
    type: z.literal("round.rolled_back"),
    providerId: z.string().min(1).max(80),
    eventId: z.string().min(1).max(160),
    sessionId: z.string().min(1).max(160),
    roundId: z.string().min(1).max(160),
    sequence: z.number().int().positive().safe(),
    occurredAt: z.string().datetime(),
    currency: z.string().regex(/^[A-Z]{3}$/),
    reason: z.string().min(1).max(500)
  }).strict()
]);

export type ProviderCallback = z.infer<typeof providerCallbackSchema>;

export type ProviderCallbackResult =
  | { status: "accepted"; callback: ProviderCallback }
  | { status: "rejected"; code: "INVALID_CALLBACK"; issues: string[] };

export function parseProviderCallback(input: unknown): ProviderCallbackResult {
  const parsed = providerCallbackSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "rejected",
      code: "INVALID_CALLBACK",
      issues: parsed.error.issues.map((issue) => issue.path.join(".") || "payload")
    };
  }
  return { status: "accepted", callback: parsed.data };
}

/**
 * Stable identity for one provider event. Persist this under a UNIQUE constraint
 * before acknowledging the callback. Never use this as a substitute for atomic
 * ledger writes or provider authentication.
 */
export function providerEventIdempotencyKey(
  providerId: string,
  eventId: string
): string {
  if (!providerId.trim() || !eventId.trim()) {
    throw new Error("providerId and eventId are required");
  }
  return `provider-event:v1:${providerId}:${eventId}`;
}

/**
 * A sequence is safe to apply only when it advances the durable session cursor.
 * Equal/lower sequences are duplicates or stale deliveries and must not be applied.
 */
export function isNextProviderSequence(
  lastAcknowledgedSequence: number,
  incomingSequence: number
): boolean {
  return Number.isSafeInteger(lastAcknowledgedSequence)
    && lastAcknowledgedSequence >= 0
    && Number.isSafeInteger(incomingSequence)
    && incomingSequence === lastAcknowledgedSequence + 1;
}
