import { NextResponse } from "next/server";

import { isOpsApp } from "../../../../../lib/app-kind";
import { getOpsAdminSession } from "../../../../../lib/auth/ops-session";

export const runtime = "nodejs";

async function requireSuperAdmin() {
  if (!isOpsApp()) return { response: NextResponse.json({ ok: false, message: "Not found" }, { status: 404 }) };
  const session = await getOpsAdminSession();
  if (!session?.adminId) return { response: NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 }) };
  if (session.role !== "super_admin") return { response: NextResponse.json({ ok: false, message: "Super admin required." }, { status: 403 }) };

  const baseUrl = process.env.AUTH_API_URL?.trim().replace(/\\/$/, "");
  const serviceKey = process.env.AUTH_SERVICE_API_KEY?.trim();
  if (!baseUrl || !serviceKey) {
    return { response: NextResponse.json({ ok: false, message: "Finance service is not configured." }, { status: 503 }) };
  }
  return { session, baseUrl, serviceKey };
}

export async function GET() {
  const access = await requireSuperAdmin();
  if ("response" in access) return access.response;
  try {
    const response = await fetch(`${access.baseUrl}/admin/payments/instructions`, {
      headers: {
        "x-auth-service-key": access.serviceKey,
        "x-finance-admin-email": access.session.email
      },
      cache: "no-store"
    });
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload ?? { ok: false, message: "Invalid finance service response." }, { status: response.status });
  } catch {
    return NextResponse.json({ ok: false, message: "Finance service unavailable." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const access = await requireSuperAdmin();
  if ("response" in access) return access.response;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, message: "Invalid payment settings." }, { status: 400 });
  }
  try {
    const response = await fetch(`${access.baseUrl}/admin/payments/instructions`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        "x-auth-service-key": access.serviceKey,
        "x-finance-admin-email": access.session.email
      },
      body: JSON.stringify(body),
      cache: "no-store"
    });
    const payload = await response.json().catch(() => null);
    return NextResponse.json(payload ?? { ok: false, message: "Invalid finance service response." }, { status: response.status });
  } catch {
    return NextResponse.json({ ok: false, message: "Finance service unavailable." }, { status: 503 });
  }
}
