import { RulesPanel } from "@/components/RulesPanel";

export default function RulesRoute() {
  return (
    <main className="py-2 sm:py-4">
      <header className="mb-8 text-center">
        <div className="mb-1 text-4xl">📖</div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          The Whole30 rules
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          What to skip and what to enjoy for the 30 days.
        </p>
      </header>
      <RulesPanel />
    </main>
  );
}
