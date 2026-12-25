import { NextResponse } from "next/server";

import { isOpsApp } from "../../../../lib/app-kind";
import { getOpsAdminSession } from "../../../../lib/auth/ops-session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isOpsApp()) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });
  const session = await getOpsAdminSession();
  if (!session?.adminId) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  if (session.role !== "super_admin") return NextResponse.json({ ok: false, message: "Super admin required." }, { status: 403 });

  const baseUrl = process.env.AUTH_API_URL?.trim().replace(/\/$/, "");
  const serviceKey = process.env.AUTH_SERVICE_API_KEY?.trim();
  if (!baseUrl || !serviceKey) {
    return NextResponse.json({ ok: false, message: "Finance service is not configured." }, { status: 503 });
  }

  const incoming = new URL(request.url);
  const status = incoming.searchParams.get("status") ?? "all";
  const limit = incoming.searchParams.get("limit") ?? "80";
  const query = new URLSearchParams({ status, limit });

  try {
    const response = await fetch(`${baseUrl}/admin/bank/statement-events?${query.toString()}`, {
      headers: {
        "x-auth-service-key": serviceKey,
        "x-finance-admin-email": session.email
      },
      cache: "no-store"
    });
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload ?? { ok: false, message: "Invalid finance service response." }, { status: response.status });
  } catch {
    return NextResponse.json({ ok: false, message: "Finance service unavailable." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!isOpsApp()) return NextResponse.json({ ok: false, message: "Not found" }, { status: 404 });
  const session = await getOpsAdminSession();
  if (!session?.adminId) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  if (session.role !== "super_admin") return NextResponse.json({ ok: false, message: "Super admin required." }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body.externalId !== "string" || typeof body.depositId !== "string") {
    return NextResponse.json({ ok: false, message: "Select a bank event and pending deposit." }, { status: 400 });
  }
  const baseUrl = process.env.AUTH_API_URL?.trim().replace(/\/$/, "");
  const serviceKey = process.env.AUTH_SERVICE_API_KEY?.trim();
  if (!baseUrl || !serviceKey) return NextResponse.json({ ok: false, message: "Finance service is not configured." }, { status: 503 });

  try {
    const response = await fetch(`${baseUrl}/admin/bank/statement-events/manual-match`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-auth-service-key": serviceKey,
        "x-finance-admin-email": session.email
      },
      body: JSON.stringify({ externalId: body.externalId, depositId: body.depositId }),
      cache: "no-store"
    });
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload ?? { ok: false, message: "Invalid finance service response." }, { status: response.status });
  } catch {
    return NextResponse.json({ ok: false, message: "Finance service unavailable." }, { status: 503 });
  }
}
