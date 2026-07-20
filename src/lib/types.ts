export type CheckInStatus = "compliant" | "slip";

export interface CheckIn {
  date: string; // YYYY-MM-DD
  status: CheckInStatus;
}

/** Raw participant record as returned by the API (no computed stats). */
export interface Participant {
  id: string;
  name: string;
  emoji: string | null;
  checkIns: CheckIn[];
}

/** The shared challenge config that everyone's tracker aligns to. */
export interface Challenge {
  startDate: string; // YYYY-MM-DD
}

/** The full app state served to an unlocked client. */
export interface AppStateData {
  startDate: string;
  participants: Participant[];
}

/** Participant enriched with stats computed on the client. */
export interface ParticipantStats extends Participant {
  dayNumber: number; // 1..30, or 0 if the challenge hasn't started yet
  daysCompliant: number;
  daysLogged: number;
  currentStreak: number;
  longestStreak: number;
  completed: boolean; // reached 30 compliant days
  lastCheckInDate: string | null;
  progressPct: number; // 0..100 toward 30 compliant days
}

/** Identity stored in the browser for the signed-in coworker. */
export interface LocalIdentity {
  id: string;
  secret: string;
  name: string;
}
