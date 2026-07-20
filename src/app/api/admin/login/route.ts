import { NextResponse } from "next/server";
import { getChallenge, isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Verify the admin secret and return the current config (code + start date).
export async function POST(request: Request) {
  try {
    if (!process.env.ADMIN_SECRET?.trim()) {
      return NextResponse.json(
        { error: "No admin secret is configured. Set ADMIN_SECRET in your environment." },
        { status: 500 }
      );
    }
    if (!isAdmin(request)) {
      return NextResponse.json({ error: "Incorrect admin key." }, { status: 401 });
    }

    const challenge = await getChallenge();
    return NextResponse.json({
      ok: true,
      startDate: challenge.startDate,
      accessCode: challenge.accessCode,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
