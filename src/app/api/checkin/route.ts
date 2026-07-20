import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { accessCodeFromRequest, getChallenge } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Set or clear a single day's status for a participant.
 * Body: { participantId, secret, date, status }
 *   status: "compliant" | "slip" | null (null clears the day).
 */
export async function POST(request: Request) {
  try {
    const challenge = await getChallenge();
    if (accessCodeFromRequest(request) !== challenge.accessCode) {
      return NextResponse.json({ error: "Access code required." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const participantId = typeof body.participantId === "string" ? body.participantId : "";
    const secret = typeof body.secret === "string" ? body.secret : "";
    const date = typeof body.date === "string" ? body.date : "";
    const status = body.status; // "compliant" | "slip" | null

    if (!participantId || !secret) {
      return NextResponse.json({ error: "Missing credentials." }, { status: 400 });
    }
    if (!ISO_DATE.test(date)) {
      return NextResponse.json({ error: "Invalid date." }, { status: 400 });
    }
    if (status !== null && status !== "compliant" && status !== "slip") {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const db = getAdminClient();

    // Verify the caller owns this participant row.
    const { data: participant, error: pErr } = await db
      .from("participants")
      .select("id, secret")
      .eq("id", participantId)
      .single();

    if (pErr || !participant) {
      return NextResponse.json({ error: "Participant not found." }, { status: 404 });
    }
    if (participant.secret !== secret) {
      return NextResponse.json({ error: "Not authorized." }, { status: 403 });
    }

    if (status === null) {
      const { error } = await db
        .from("check_ins")
        .delete()
        .eq("participant_id", participantId)
        .eq("day_date", date);
      if (error) throw error;
    } else {
      const { error } = await db.from("check_ins").upsert(
        {
          participant_id: participantId,
          day_date: date,
          status,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "participant_id,day_date" }
      );
      if (error) throw error;
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
