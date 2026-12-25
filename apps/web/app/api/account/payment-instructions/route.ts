import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "../../../../lib/auth/options";

export const runtime = "nodejs";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const authApiUrl = process.env.AUTH_API_URL?.trim().replace(/\\/$/, "");
  if (!authApiUrl) {
    return NextResponse.json({ ok: false, message: "Payment service unavailable." }, { status: 503 });
  }

  try {
    const response = await fetch(`${authApiUrl}/payments/instructions`, { cache: "no-store" });
    if (!response.ok) {
      return NextResponse.json({ ok: false, message: "Payment instructions unavailable." }, { status: response.status });
    }
    const payload = await response.json();
    return NextResponse.json({ ok: true, instructions: payload.instructions });
  } catch {
    return NextResponse.json({ ok: false, message: "Payment service unavailable." }, { status: 503 });
  }
}
