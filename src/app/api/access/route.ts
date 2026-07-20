import { NextResponse } from "next/server";
import { getChallenge } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Verify a 4-digit access code. Returns ok:true if it matches.
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const challenge = await getChallenge();

    if (code !== challenge.accessCode) {
      return NextResponse.json(
        { ok: false, error: "That code isn't right. Check your invite and try again." },
        { status: 401 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
