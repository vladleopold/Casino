import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";

import { authOptions } from "../../../../../../lib/auth/options";
import {
  getRemoteCoinStrikeSandboxProfile,
  playRemoteCoinStrikeSandboxRound
} from "../../../../../../lib/auth/remote-store-users";

export const runtime = "nodejs";

const roundSchema = z.object({
  stake: z.number().int().min(1).max(500),
  idempotencyKey: z.string().uuid()
});

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const profile = await getRemoteCoinStrikeSandboxProfile(session.user.id);
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    const message = error instanceof Error ? error.message : "sandbox_unavailable";
    const status = message === "user_not_found" ? 404 : 503;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = roundSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "invalid_payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await playRemoteCoinStrikeSandboxRound({
      userId: session.user.id,
      stake: parsed.data.stake,
      idempotencyKey: parsed.data.idempotencyKey
    });
    const profile = await getRemoteCoinStrikeSandboxProfile(session.user.id);

    return NextResponse.json({
      ok: true,
      round: result.round,
      replayed: result.replayed,
      profile
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "sandbox_round_failed";
    const status =
      message === "insufficient_sandbox_credits" || message === "idempotency_conflict"
        ? 409
        : message === "invalid_stake" || message === "invalid_idempotency_key"
          ? 400
          : message === "user_not_found"
            ? 404
            : 503;

    return NextResponse.json({ ok: false, error: message }, { status });
  }
}
