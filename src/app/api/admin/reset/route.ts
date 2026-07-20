import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabaseAdmin";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ZERO_UUID = "00000000-0000-0000-0000-000000000000";

// Admin: clear all participants and check-ins to start the challenge over.
// The challenge config (start date + access code) is kept.
export async function POST(request: Request) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: "Not authorized." }, { status: 401 });
    }

    const db = getAdminClient();
    // Deleting participants cascades to their check-ins. The filter matches all
    // rows (Supabase requires a filter on delete).
    const { error } = await db.from("participants").delete().neq("id", ZERO_UUID);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
