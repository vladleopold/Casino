import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      code: "PRELAUNCH_ONLY",
      message: "Поповнення балансу недоступне: проєкт не має активної операторської ліцензії."
    },
    { status: 403 }
  );
}
