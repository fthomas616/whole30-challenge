import { CHALLENGE_LENGTH } from "./whole30";
import type { Participant, ParticipantStats } from "./types";

/** Today's date in the viewer's local timezone as YYYY-MM-DD. */
export function todayISO(): string {
  return toISO(new Date());
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parse a YYYY-MM-DD string to a local-midnight Date. */
export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysISO(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Whole number of days from a -> b (b later => positive). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86_400_000);
}

/** The 30 calendar dates of the challenge, day 1..30. */
export function challengeDates(startDate: string): string[] {
  return Array.from({ length: CHALLENGE_LENGTH }, (_, i) => addDaysISO(startDate, i));
}

function computeStreaks(compliant: Set<string>, today: string) {
  // Longest run of consecutive compliant calendar days.
  const sorted = [...compliant].sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
    prev = d;
  }

  // Current streak: walk back from today. If today isn't logged yet, allow the
  // streak to end yesterday so it doesn't reset before you've checked in today.
  let cursor = today;
  if (!compliant.has(cursor)) cursor = addDaysISO(cursor, -1);
  let current = 0;
  while (compliant.has(cursor)) {
    current += 1;
    cursor = addDaysISO(cursor, -1);
  }

  return { longest, current };
}

export function computeStats(
  p: Participant,
  startDate: string,
  today: string
): ParticipantStats {
  const compliant = new Set<string>();
  let daysLogged = 0;
  let lastCheckInDate: string | null = null;

  for (const c of p.checkIns) {
    daysLogged += 1;
    if (c.status === "compliant") compliant.add(c.date);
    if (!lastCheckInDate || c.date > lastCheckInDate) lastCheckInDate = c.date;
  }

  const daysCompliant = compliant.size;
  const { longest, current } = computeStreaks(compliant, today);

  const rawDay = daysBetween(startDate, today) + 1;
  const dayNumber = rawDay < 1 ? 0 : Math.min(rawDay, CHALLENGE_LENGTH);

  return {
    ...p,
    dayNumber,
    daysCompliant,
    daysLogged,
    currentStreak: current,
    longestStreak: longest,
    completed: daysCompliant >= CHALLENGE_LENGTH,
    lastCheckInDate,
    progressPct: Math.min(100, Math.round((daysCompliant / CHALLENGE_LENGTH) * 100)),
  };
}

/** Rank: most compliant days, then longest current streak, then name. */
export function rankParticipants(list: ParticipantStats[]): ParticipantStats[] {
  return [...list].sort((a, b) => {
    if (b.daysCompliant !== a.daysCompliant) return b.daysCompliant - a.daysCompliant;
    if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
    if (b.longestStreak !== a.longestStreak) return b.longestStreak - a.longestStreak;
    return a.name.localeCompare(b.name);
  });
}
