import { getAdminClient } from "./supabaseAdmin";

export interface ChallengeConfig {
  startDate: string;
  accessCode: string;
}

/** Read the single challenge config row. */
export async function getChallenge(): Promise<ChallengeConfig> {
  const db = getAdminClient();
  const { data, error } = await db
    .from("challenge")
    .select("start_date, access_code")
    .eq("id", 1)
    .single();

  if (error || !data) {
    throw new Error(
      "Challenge is not set up. Run supabase/schema.sql in your Supabase SQL editor."
    );
  }
  return { startDate: data.start_date as string, accessCode: data.access_code as string };
}

export function accessCodeFromRequest(request: Request): string {
  return request.headers.get("x-access-code")?.trim() ?? "";
}

/** True if the request carries the correct admin secret. */
export function isAdmin(request: Request): boolean {
  const secret = process.env.ADMIN_SECRET?.trim();
  const provided = request.headers.get("x-admin-secret")?.trim();
  return Boolean(secret) && provided === secret;
}

/** A fresh random 4-digit access code, e.g. "0427". */
export function randomAccessCode(): string {
  return String(Math.floor(Math.random() * 10000)).padStart(4, "0");
}
