"use client";

import { useCallback, useEffect, useState } from "react";
import { useApp } from "./Chrome";
import { parseISO, todayISO } from "@/lib/stats";

interface Config {
  startDate: string;
  accessCode: string;
}

export function AdminPanel() {
  const { adminSecret, setAdmin, clearAdmin, setAccess } = useApp();
  const [config, setConfig] = useState<Config | null>(null);
  const [loading, setLoading] = useState(false);

  // Verify the stored admin secret on mount (and load current config).
  useEffect(() => {
    if (!adminSecret) return;
    setLoading(true);
    fetch("/api/admin/login", {
      method: "POST",
      headers: { "x-admin-secret": adminSecret },
    })
      .then(async (res) => {
        if (!res.ok) {
          clearAdmin();
          return;
        }
        const json = await res.json();
        setConfig({ startDate: json.startDate, accessCode: json.accessCode });
      })
      .finally(() => setLoading(false));
  }, [adminSecret, clearAdmin]);

  if (!adminSecret || (!config && !loading)) {
    return <AdminLogin onLoggedIn={setAdmin} onConfig={setConfig} />;
  }
  if (!config) {
    return <p className="py-16 text-center text-slate-400">Loading…</p>;
  }

  return (
    <Controls
      secret={adminSecret}
      config={config}
      setConfig={setConfig}
      onSyncAccess={setAccess}
      onSignOut={clearAdmin}
    />
  );
}

// ---------------------------------------------------------------------------

function AdminLogin({
  onLoggedIn,
  onConfig,
}: {
  onLoggedIn: (secret: string) => void;
  onConfig: (c: Config) => void;
}) {
  const [secret, setSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "x-admin-secret": secret },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Incorrect admin key");
      onConfig({ startDate: json.startDate, accessCode: json.accessCode });
      onLoggedIn(secret);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Incorrect admin key");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="py-6">
      <form
        onSubmit={submit}
        className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white/80 p-8 text-center shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="text-4xl">🛠️</div>
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">
          Admin sign-in
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Enter your admin key to manage the challenge.
        </p>
        <input
          type="password"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          autoFocus
          placeholder="Admin key"
          className="mt-5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-brand-500/30"
        />
        {err && <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">{err}</p>}
        <button
          type="submit"
          disabled={busy || !secret}
          className="mt-5 w-full rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? "Checking…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

// ---------------------------------------------------------------------------

function Controls({
  secret,
  config,
  setConfig,
  onSyncAccess,
  onSignOut,
}: {
  secret: string;
  config: Config;
  setConfig: (c: Config) => void;
  onSyncAccess: (code: string) => void;
  onSignOut: () => void;
}) {
  const [startDate, setStartDate] = useState(config.startDate);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const post = useCallback(
    async (body: Record<string, unknown>) => {
      const res = await fetch("/api/admin/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-secret": secret },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed");
      return json as Config & { ok: true };
    },
    [secret]
  );

  async function saveStartDate() {
    setBusy("date");
    setNote(null);
    try {
      const json = await post({ startDate });
      setConfig({ startDate: json.startDate, accessCode: json.accessCode });
      setNote("Start date saved.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  async function regenerate() {
    if (
      !confirm(
        "Generate a new team code? The old code stops working, so you'll need to re-send the invite to everyone."
      )
    )
      return;
    setBusy("code");
    setNote(null);
    try {
      const json = await post({ regenerateCode: true });
      setConfig({ startDate: json.startDate, accessCode: json.accessCode });
      onSyncAccess(json.accessCode); // keep the admin's own session unlocked
      setNote("New team code generated.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  async function reset() {
    if (
      !confirm(
        "Reset the challenge? This permanently deletes ALL participants and their check-ins so everyone starts over. This cannot be undone."
      )
    )
      return;
    setBusy("reset");
    setNote(null);
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "x-admin-secret": secret },
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed");
      setNote("Challenge reset — everyone has been cleared.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="space-y-6 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          Admin
        </h1>
        <button
          onClick={onSignOut}
          className="text-xs text-slate-400 hover:text-slate-600 hover:underline dark:text-slate-500 dark:hover:text-slate-300"
        >
          Sign out
        </button>
      </div>

      {note && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
          {note}
        </div>
      )}

      {/* Start date */}
      <Card title="Challenge start date" icon="📅">
        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
          Day 1 for everyone. The 30-day calendar counts from here.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-brand-500/30"
          />
          <button
            onClick={saveStartDate}
            disabled={busy === "date" || startDate === config.startDate}
            className="rounded-xl bg-brand-600 px-4 py-2 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {busy === "date" ? "Saving…" : "Save"}
          </button>
        </div>
      </Card>

      {/* Invites */}
      <InviteCard config={config} onRegenerate={regenerate} regenerating={busy === "code"} />

      {/* Reset */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5 dark:border-rose-500/30 dark:bg-rose-500/5">
        <h3 className="flex items-center gap-2 font-semibold text-rose-800 dark:text-rose-300">
          <span>⚠️</span> Reset challenge
        </h3>
        <p className="mt-1 text-sm text-rose-700/80 dark:text-rose-300/70">
          Deletes every participant and all check-ins so the whole team starts over.
          Your start date and team code are kept.
        </p>
        <button
          onClick={reset}
          disabled={busy === "reset"}
          className="mt-3 rounded-xl border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/40 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10"
        >
          {busy === "reset" ? "Resetting…" : "Reset & start over"}
        </button>
      </div>
    </main>
  );
}

function InviteCard({
  config,
  onRegenerate,
  regenerating,
}: {
  config: Config;
  onRegenerate: () => void;
  regenerating: boolean;
}) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const message = `You're invited to our Whole30 team challenge! 🥑

Join here: ${origin}
Team code: ${config.accessCode}
We start ${formatDate(config.startDate)}.

Open the link, enter the code, add your name, and check in each day.`;

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setCopied("Couldn't copy — select and copy manually.");
    }
  }

  return (
    <Card title="Invite your coworkers" icon="✉️">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-800/60">
          <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Team code
          </div>
          <div className="mt-1 text-3xl font-bold tracking-[0.3em] text-slate-900 dark:text-slate-100">
            {config.accessCode}
          </div>
          <button
            onClick={onRegenerate}
            disabled={regenerating}
            className="mt-2 text-xs text-slate-500 underline-offset-2 hover:text-slate-700 hover:underline disabled:opacity-50 dark:text-slate-400 dark:hover:text-slate-200"
          >
            {regenerating ? "Generating…" : "Generate new code"}
          </button>
        </div>
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
          <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Join link
          </div>
          <div className="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">
            {origin || "…"}
          </div>
          <button
            onClick={() => copy(origin, "link")}
            className="mt-2 text-xs text-brand-600 underline-offset-2 hover:underline dark:text-brand-400"
          >
            {copied === "link" ? "Copied!" : "Copy link"}
          </button>
        </div>
      </div>

      <button
        onClick={() => copy(message, "message")}
        className="mt-4 w-full rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white transition hover:bg-brand-700"
      >
        {copied === "message" ? "Copied! Paste into Teams or email ✓" : "Copy invite message"}
      </button>
      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
        Paste it into Teams, Slack, or an email to your coworkers.
      </p>
    </Card>
  );
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70">
      <h3 className="mb-1 flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
        <span>{icon}</span> {title}
      </h3>
      {children}
    </section>
  );
}

function formatDate(iso: string): string {
  return parseISO(iso).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
