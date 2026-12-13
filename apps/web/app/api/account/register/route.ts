import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      code: "PRELAUNCH_ONLY",
      message: "Реєстрація гравців недоступна: проєкт перебуває в демонстраційному режимі."
    },
    { status: 403 }
  );
}
