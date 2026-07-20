import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { getChallenge, isAdmin, randomAccessCode } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Admin: update the start date and/or regenerate the 4-digit access code.
// Body: { startDate?: string, regenerateCode?: boolean }
export async function POST(request: Request) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: "Not authorized." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const update: Record<string, string> = { updated_at: new Date().toISOString() };

    if (typeof body.startDate === "string") {
      if (!ISO_DATE.test(body.startDate)) {
        return NextResponse.json({ error: "Invalid start date." }, { status: 400 });
      }
      update.start_date = body.startDate;
    }
    if (body.regenerateCode === true) {
      update.access_code = randomAccessCode();
    }

    const db = getAdminClient();
    const { error } = await db.from("challenge").update(update).eq("id", 1);
    if (error) throw error;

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
