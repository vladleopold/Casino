import { NextResponse } from "next/server";
import { z } from "zod";

import { isOpsApp } from "../../../../../../../lib/app-kind";
import { getOpsAdminSession } from "../../../../../../../lib/auth/ops-session";
import {
  getRemoteCoinStrikeSandboxRtp,
  updateRemoteCoinStrikeSandboxRtp
} from "../../../../../../../lib/auth/remote-store-users";

export const runtime = "nodejs";

const updateSchema = z.object({
  rtpBps: z.number().int().min(8_500).max(10_000)
});

async function requireOpsAdmin() {
  if (!isOpsApp()) {
    return { response: NextResponse.json({ ok: false, error: "not_found" }, { status: 404 }) };
  }

  const session = await getOpsAdminSession();
  if (!session?.adminId) {
    return { response: NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 }) };
  }

  return { session };
}

export async function GET() {
  const access = await requireOpsAdmin();
  if ("response" in access) return access.response;

  try {
    const data = await getRemoteCoinStrikeSandboxRtp();
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "rtp_unavailable" },
      { status: 503 }
    );
  }
}

export async function PATCH(request: Request) {
  const access = await requireOpsAdmin();
  if ("response" in access) return access.response;

  if (access.session.role !== "super_admin") {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }

  const payload = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "invalid_payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const config = await updateRemoteCoinStrikeSandboxRtp({
      rtpBps: parsed.data.rtpBps,
      updatedBy: access.session.email
    });
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "rtp_update_failed" },
      { status: 503 }
    );
  }
}
