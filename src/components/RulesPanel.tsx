import { AVOID_RULES, ENJOY_RULES, SLIP_NOTE } from "@/lib/whole30";

export function RulesPanel() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-5 dark:border-rose-500/25 dark:bg-rose-500/5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-rose-900 dark:text-rose-300">
          <span>🚫</span> Skip for 30 days
        </h3>
        <ul className="space-y-3">
          {AVOID_RULES.map((r) => (
            <li key={r.title} className="flex gap-3">
              <span className="text-xl leading-none">{r.icon}</span>
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">{r.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{r.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-brand-100 bg-brand-50/70 p-5 dark:border-brand-500/25 dark:bg-brand-500/5">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-brand-900 dark:text-brand-300">
          <span>✅</span> Enjoy freely
        </h3>
        <ul className="space-y-3">
          {ENJOY_RULES.map((r) => (
            <li key={r.title} className="flex gap-3">
              <span className="text-xl leading-none">{r.icon}</span>
              <div>
                <p className="font-medium text-slate-800 dark:text-slate-100">{r.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">{r.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-xl bg-white/70 p-3 text-xs text-slate-600 dark:bg-slate-900/50 dark:text-slate-300">
          💡 {SLIP_NOTE}
        </p>
      </div>
    </div>
  );
}
