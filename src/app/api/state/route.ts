import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { accessCodeFromRequest, getChallenge } from "@/lib/auth";
import type { CheckInStatus, Participant } from "@/lib/types";

export const dynamic = "force-dynamic";

// Everything the unlocked client needs: the shared start date + all participants.
export async function GET(request: Request) {
  try {
    const challenge = await getChallenge();
    if (accessCodeFromRequest(request) !== challenge.accessCode) {
      return NextResponse.json({ error: "Access code required." }, { status: 401 });
    }

    const db = getAdminClient();
    const [{ data: people, error: pErr }, { data: checks, error: cErr }] =
      await Promise.all([
        db
          .from("participants")
          .select("id, name, emoji")
          .order("created_at", { ascending: true }),
        db.from("check_ins").select("participant_id, day_date, status"),
      ]);

    if (pErr) throw pErr;
    if (cErr) throw cErr;

    const byId = new Map<string, Participant>();
    for (const p of people ?? []) {
      byId.set(p.id, { id: p.id, name: p.name, emoji: p.emoji, checkIns: [] });
    }
    for (const c of checks ?? []) {
      byId.get(c.participant_id)?.checkIns.push({
        date: c.day_date,
        status: c.status as CheckInStatus,
      });
    }

    return NextResponse.json({
      startDate: challenge.startDate,
      participants: [...byId.values()],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
