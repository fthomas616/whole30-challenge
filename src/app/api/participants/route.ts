import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { accessCodeFromRequest, getChallenge } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Join the challenge. Requires the access code. Everyone shares the challenge
// start date, so no per-person date is needed.
export async function POST(request: Request) {
  try {
    const challenge = await getChallenge();
    if (accessCodeFromRequest(request) !== challenge.accessCode) {
      return NextResponse.json({ error: "Access code required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const emoji = typeof body.emoji === "string" ? body.emoji.trim().slice(0, 8) : "";

    if (!name || name.length > 40) {
      return NextResponse.json(
        { error: "Please enter a name (1–40 characters)." },
        { status: 400 }
      );
    }

    const db = getAdminClient();
    const secret = randomUUID();

    const { data, error } = await db
      .from("participants")
      .insert({ name, emoji: emoji || null, secret })
      .select("id, name, emoji")
      .single();

    if (error) throw error;

    return NextResponse.json({
      id: data.id,
      secret,
      name: data.name,
      emoji: data.emoji,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
