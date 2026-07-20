"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "./Chrome";
import type {
  CheckInStatus,
  LocalIdentity,
  Participant,
  ParticipantStats,
} from "@/lib/types";
import {
  challengeDates,
  computeStats,
  daysBetween,
  rankParticipants,
  parseISO,
  todayISO,
} from "@/lib/stats";
import { CHALLENGE_LENGTH } from "@/lib/whole30";

const IDENTITY_KEY = "whole30-identity";
const POLL_MS = 5000;
const AVATARS = ["🥑", "🥦", "🍳", "🥩", "🐟", "🍓", "🥕", "🌶️", "🥥", "💪", "🔥", "⭐"];

export function ChallengePage() {
  const { accessCode, clearAccess } = useApp();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [startDate, setStartDate] = useState<string | null>(null);
  const [identity, setIdentity] = useState<LocalIdentity | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<Set<string>>(new Set());

  const today = todayISO();
  const prevCompliant = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(IDENTITY_KEY);
      if (raw) setIdentity(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!accessCode) return;
    try {
      const res = await fetch("/api/state", {
        headers: { "x-access-code": accessCode },
        cache: "no-store",
      });
      if (res.status === 401) {
        clearAccess();
        return;
      }
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to load");
      const json = await res.json();
      const list: Participant[] = json.participants;

      const gained = new Set<string>();
      for (const p of list) {
        const count = p.checkIns.filter((c) => c.status === "compliant").length;
        const prev = prevCompliant.current.get(p.id);
        if (prev !== undefined && count > prev) gained.add(p.id);
        prevCompliant.current.set(p.id, count);
      }
      setParticipants(list);
      setStartDate(json.startDate);
      setError(null);
      if (gained.size) {
        setFlash(gained);
        setTimeout(() => setFlash(new Set()), 1300);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoaded(true);
    }
  }, [accessCode, clearAccess]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const ranked = useMemo(() => {
    if (!startDate) return [];
    return rankParticipants(
      participants.map((p) => computeStats(p, startDate, today))
    );
  }, [participants, startDate, today]);

  const me = useMemo(
    () => (identity ? ranked.find((p) => p.id === identity.id) ?? null : null),
    [ranked, identity]
  );

  // If our stored identity vanished from the server (e.g. admin reset), sign out.
  useEffect(() => {
    if (loaded && identity && participants.length > 0) {
      if (!participants.some((p) => p.id === identity.id)) {
        localStorage.removeItem(IDENTITY_KEY);
        setIdentity(null);
      }
    }
  }, [loaded, identity, participants]);

  const handleJoin = useCallback(
    (newIdentity: LocalIdentity) => {
      localStorage.setItem(IDENTITY_KEY, JSON.stringify(newIdentity));
      setIdentity(newIdentity);
      refresh();
    },
    [refresh]
  );

  const handleLeave = useCallback(() => {
    localStorage.removeItem(IDENTITY_KEY);
    setIdentity(null);
  }, []);

  const setDay = useCallback(
    async (date: string, status: CheckInStatus | null) => {
      if (!identity || !accessCode) return;
      setParticipants((prev) =>
        prev.map((p) => {
          if (p.id !== identity.id) return p;
          const others = p.checkIns.filter((c) => c.date !== date);
          return { ...p, checkIns: status ? [...others, { date, status }] : others };
        })
      );
      try {
        const res = await fetch("/api/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-access-code": accessCode },
          body: JSON.stringify({
            participantId: identity.id,
            secret: identity.secret,
            date,
            status,
          }),
        });
        if (res.status === 401) return clearAccess();
        if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to save");
      } finally {
        refresh();
      }
    },
    [identity, accessCode, clearAccess, refresh]
  );

  return (
    <main className="py-2 sm:py-4">
      <Hero startDate={startDate} count={participants.length} />

      {error && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          ⚠️ {error}
        </div>
      )}

      {!identity ? (
        <JoinCard onJoin={handleJoin} accessCode={accessCode} />
      ) : (
        <div className="space-y-10">
          {me && startDate && (
            <MyTracker
              me={me}
              startDate={startDate}
              onSetDay={setDay}
              today={today}
              onLeave={handleLeave}
            />
          )}

          <section>
            <SectionTitle>
              🏆 Leaderboard{" "}
              <LiveDot />
            </SectionTitle>
            <Leaderboard ranked={ranked} meId={identity.id} flash={flash} />
          </section>
        </div>
      )}
    </main>
  );
}

// ---------------------------------------------------------------------------

function Hero({ startDate, count }: { startDate: string | null; count: number }) {
  const today = todayISO();
  let status = "";
  if (startDate) {
    const day = daysBetween(startDate, today) + 1;
    if (day < 1) status = `Starts ${formatDate(startDate)}`;
    else if (day > CHALLENGE_LENGTH) status = "Challenge complete 🎉";
    else status = `Day ${day} of ${CHALLENGE_LENGTH}`;
  }
  return (
    <header className="mb-8 text-center">
      <div className="mb-1 text-4xl">🥑</div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
        Whole30 Team Challenge
      </h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        30 days, real food, together. Check in daily and climb the board.
      </p>
      <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
        {count} {count === 1 ? "person" : "people"} in{status ? ` · ${status}` : ""}
      </p>
    </header>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 text-xl font-semibold text-slate-900 dark:text-slate-100">
      {children}
    </h2>
  );
}

function LiveDot() {
  return (
    <span className="ml-2 inline-flex items-center gap-1.5 align-middle text-xs font-normal text-brand-700 dark:text-brand-300">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500" />
      </span>
      live
    </span>
  );
}

// ---------------------------------------------------------------------------

function JoinCard({
  onJoin,
  accessCode,
}: {
  onJoin: (id: LocalIdentity) => void;
  accessCode: string | null;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState(AVATARS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessCode) return;
    setSubmitting(true);
    setErr(null);
    try {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-access-code": accessCode },
        body: JSON.stringify({ name, emoji }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not join");
      onJoin({ id: json.id, secret: json.secret, name: json.name });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not join");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
    >
      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
        Join the challenge
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Add yourself to the board. New to Whole30?{" "}
        <Link href="/rules" className="font-medium text-brand-600 hover:underline dark:text-brand-400">
          Read the rules
        </Link>
        .
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Your name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            placeholder="e.g. Frank T."
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-brand-500/30"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Pick an avatar
          </label>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() => setEmoji(a)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-xl transition ${
                  emoji === a
                    ? "border-brand-500 bg-brand-50 ring-2 ring-brand-200 dark:bg-brand-500/15 dark:ring-brand-500/30"
                    : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        </div>

        {err && <p className="text-sm text-rose-600 dark:text-rose-400">{err}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
        >
          {submitting ? "Joining…" : "Let's go 🚀"}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------

function MyTracker({
  me,
  startDate,
  onSetDay,
  today,
  onLeave,
}: {
  me: ParticipantStats;
  startDate: string;
  onSetDay: (date: string, status: CheckInStatus | null) => void;
  today: string;
  onLeave: () => void;
}) {
  const statusByDate = useMemo(() => {
    const m = new Map<string, CheckInStatus>();
    for (const c of me.checkIns) m.set(c.date, c.status);
    return m;
  }, [me.checkIns]);

  const dates = challengeDates(startDate);
  const todayStatus = statusByDate.get(today);
  const todayInRange = dates.includes(today);

  function cycle(date: string) {
    const cur = statusByDate.get(date);
    const next: CheckInStatus | null =
      cur === undefined ? "compliant" : cur === "compliant" ? "slip" : null;
    onSetDay(date, next);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl dark:bg-brand-500/15">
            {me.emoji ?? "🙂"}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {me.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {me.dayNumber === 0
                ? `Starts ${formatDate(startDate)}`
                : me.completed
                ? "🎉 30 days complete!"
                : `Day ${me.dayNumber} of ${CHALLENGE_LENGTH}`}
            </p>
          </div>
        </div>
        <button
          onClick={onLeave}
          className="text-xs text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline dark:text-slate-500 dark:hover:text-slate-300"
        >
          Not you?
        </button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Compliant days" value={`${me.daysCompliant}/${CHALLENGE_LENGTH}`} />
        <Stat label="Current streak" value={`${me.currentStreak} 🔥`} />
        <Stat label="Best streak" value={`${me.longestStreak}`} />
      </div>

      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-brand-500 transition-all"
          style={{ width: `${me.progressPct}%` }}
        />
      </div>

      {todayInRange && !me.completed && (
        <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
          <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            How did today go?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => onSetDay(today, "compliant")}
              className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                todayStatus === "compliant"
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-brand-200 bg-white text-brand-700 hover:bg-brand-50 dark:border-brand-500/30 dark:bg-slate-900 dark:text-brand-300 dark:hover:bg-brand-500/10"
              }`}
            >
              ✅ Stayed compliant
            </button>
            <button
              onClick={() => onSetDay(today, "slip")}
              className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                todayStatus === "slip"
                  ? "border-rose-500 bg-rose-500 text-white"
                  : "border-rose-200 bg-white text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-500/10"
              }`}
            >
              ✗ Had a slip
            </button>
          </div>
        </div>
      )}

      <div className="mt-6">
        <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          Your 30 days{" "}
          <span className="font-normal text-slate-400 dark:text-slate-500">
            — tap a day to change it
          </span>
        </p>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
          {dates.map((date, i) => {
            const status = statusByDate.get(date);
            const isToday = date === today;
            const isFuture = daysBetween(today, date) > 0;
            return (
              <button
                key={date}
                disabled={isFuture}
                onClick={() => cycle(date)}
                title={formatDate(date)}
                className={cellClass(status, isToday, isFuture)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <Legend />
      </div>
    </section>
  );
}

function cellClass(
  status: CheckInStatus | undefined,
  isToday: boolean,
  isFuture: boolean
): string {
  const base =
    "aspect-square min-w-0 rounded-lg text-xs font-semibold flex items-center justify-center transition select-none";
  const ring = isToday ? " ring-2 ring-brand-400 ring-offset-1 ring-offset-white dark:ring-offset-slate-900" : "";
  if (isFuture)
    return `${base} bg-slate-50 text-slate-300 cursor-not-allowed dark:bg-slate-800/50 dark:text-slate-600${ring}`;
  if (status === "compliant")
    return `${base} bg-brand-500 text-white hover:bg-brand-600${ring}`;
  if (status === "slip")
    return `${base} bg-rose-400 text-white hover:bg-rose-500${ring}`;
  return `${base} bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700${ring}`;
}

function Legend() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded bg-brand-500" /> Compliant
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded bg-rose-400" /> Slip
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded bg-slate-100 dark:bg-slate-700" /> Not logged
      </span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
      <div className="text-lg font-bold text-slate-900 dark:text-slate-100">{value}</div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function Leaderboard({
  ranked,
  meId,
  flash,
}: {
  ranked: ParticipantStats[];
  meId: string;
  flash: Set<string>;
}) {
  if (ranked.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
        No one's on the board yet. Be the first! 🥇
      </p>
    );
  }

  return (
    <ol className="space-y-2">
      {ranked.map((p, i) => {
        const isMe = p.id === meId;
        return (
          <li
            key={p.id}
            className={`flex items-center gap-3 rounded-2xl border p-3 sm:p-4 ${
              isMe
                ? "border-brand-300 bg-brand-50/60 dark:border-brand-500/40 dark:bg-brand-500/10"
                : "border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/60"
            } ${flash.has(p.id) ? "row-pulse" : ""}`}
          >
            <div className="w-8 shrink-0 text-center text-lg font-bold text-slate-400 dark:text-slate-500 tabular-nums">
              {medal(i)}
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm dark:bg-slate-800">
              {p.emoji ?? "🙂"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                  {p.name}
                </span>
                {isMe && (
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    you
                  </span>
                )}
                {p.completed && <span title="Finished!">🏅</span>}
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-brand-500"
                  style={{ width: `${p.progressPct}%` }}
                />
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {p.daysCompliant}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">days</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                {p.currentStreak}🔥
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">streak</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function medal(index: number): string {
  if (index === 0) return "🥇";
  if (index === 1) return "🥈";
  if (index === 2) return "🥉";
  return String(index + 1);
}

function formatDate(iso: string): string {
  return parseISO(iso).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
