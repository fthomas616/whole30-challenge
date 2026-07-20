"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
} from "react";

type Theme = "light" | "dark";

interface AppState {
  accessCode: string | null;
  setAccess: (code: string) => void;
  clearAccess: () => void;
  adminSecret: string | null;
  setAdmin: (secret: string) => void;
  clearAdmin: () => void;
  theme: Theme;
  toggleTheme: () => void;
}

const AppCtx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used within <Chrome>");
  return ctx;
}

const ACCESS_KEY = "whole30-access";
const ADMIN_KEY = "whole30-admin";
const THEME_KEY = "whole30-theme";

export function Chrome({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [accessCode, setAccessCode] = useState<string | null>(null);
  const [adminSecret, setAdminSecret] = useState<string | null>(null);

  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_KEY) as Theme | null;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(storedTheme ?? (prefersDark ? "dark" : "light"));
    setAccessCode(localStorage.getItem(ACCESS_KEY));
    setAdminSecret(localStorage.getItem(ADMIN_KEY));
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(THEME_KEY, theme);
  }, [theme, mounted]);

  const setAccess = useCallback((code: string) => {
    localStorage.setItem(ACCESS_KEY, code);
    setAccessCode(code);
  }, []);
  const clearAccess = useCallback(() => {
    localStorage.removeItem(ACCESS_KEY);
    setAccessCode(null);
  }, []);
  const setAdmin = useCallback((secret: string) => {
    localStorage.setItem(ADMIN_KEY, secret);
    setAdminSecret(secret);
  }, []);
  const clearAdmin = useCallback(() => {
    localStorage.removeItem(ADMIN_KEY);
    setAdminSecret(null);
  }, []);
  const toggleTheme = useCallback(
    () => setTheme((t) => (t === "dark" ? "light" : "dark")),
    []
  );

  const state: AppState = {
    accessCode,
    setAccess,
    clearAccess,
    adminSecret,
    setAdmin,
    clearAdmin,
    theme,
    toggleTheme,
  };

  return (
    <AppCtx.Provider value={state}>
      <div
        className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 [background-image:radial-gradient(1100px_520px_at_50%_-12%,#dcfce7_0%,transparent_62%)] dark:[background-image:radial-gradient(1100px_520px_at_50%_-12%,#0f2a1a_0%,transparent_62%)]"
      >
        <NavBar mounted={mounted} unlocked={Boolean(accessCode)} />
        <div className="mx-auto max-w-3xl px-4 pb-16">
          {!mounted ? (
            <Splash />
          ) : accessCode ? (
            children
          ) : (
            <AccessGate onUnlock={setAccess} />
          )}
        </div>
      </div>
    </AppCtx.Provider>
  );
}

function NavBar({ mounted, unlocked }: { mounted: boolean; unlocked: boolean }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useApp();

  const link = (href: string, label: string) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
          active
            ? "bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
      <Link href="/" className="flex items-center gap-2 font-bold tracking-tight">
        <span className="text-xl">🥑</span>
        <span className="hidden sm:inline">Whole30</span>
      </Link>

      <div className="flex items-center gap-1">
        {mounted && unlocked && (
          <>
            {link("/", "Challenge")}
            {link("/rules", "Rules")}
            {link("/admin", "Admin")}
          </>
        )}
        <button
          onClick={toggleTheme}
          aria-label="Toggle light or dark theme"
          className="ml-1 flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {mounted && theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </nav>
  );
}

function Splash() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="animate-pulse text-4xl">🥑</div>
    </div>
  );
}

function AccessGate({ onUnlock }: { onUnlock: (code: string) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Incorrect code");
      onUnlock(code);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Incorrect code");
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white/80 p-8 text-center shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/70"
      >
        <div className="text-4xl">🔒</div>
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">
          Enter your team code
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Your 4-digit code is in the invite from your challenge admin.
        </p>

        <input
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          inputMode="numeric"
          autoFocus
          aria-label="4-digit access code"
          placeholder="••••"
          className="mt-5 w-full rounded-xl border border-slate-300 bg-white py-3 text-center text-3xl font-bold tracking-[0.5em] text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-brand-500/30"
        />

        {err && <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">{err}</p>}

        <button
          type="submit"
          disabled={busy || code.length !== 4}
          className="mt-5 w-full rounded-xl bg-brand-600 px-4 py-2.5 font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {busy ? "Checking…" : "Unlock"}
        </button>
      </form>
    </div>
  );
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}
