import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(
    {
      status: false,
      code: "PRELAUNCH_ONLY",
      error: "Ігрові сесії вимкнені: це демонстраційний прототип без операторської ліцензії."
    },
    { status: 403 }
  );
}
