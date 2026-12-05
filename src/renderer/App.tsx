import { useState } from "react";
import { PlannerForm } from "@/PlannerForm";
import { TokenSettings } from "@/TokenSettings";

export function App() {
  const [ready, setReady] = useState(false);

  return (
    <main className="min-h-screen px-4 pb-20 pt-8 text-[var(--ink)] sm:px-8 sm:pt-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between gap-6">
          <a
            href="#planner"
            aria-label="Thoughtzip home"
            onClick={() => setReady(false)}
            className="flex items-center gap-3 rounded-lg outline-offset-4 focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            <span className="grid size-11 place-items-center rounded-2xl bg-[var(--green)] text-lg font-bold text-white shadow-sm">
              T
            </span>
            <span className="text-xl font-semibold tracking-tight">
              thoughtzip
            </span>
          </a>
          <span className="rounded-full border border-[var(--line)] bg-white/80 px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
            Private · on this device
          </span>
        </header>
        <section
          hidden={ready}
          className="rounded-[2rem] border border-[var(--line)] bg-white/85 px-6 py-8 shadow-[0_18px_55px_-36px_rgba(25,52,45,0.35)] sm:px-10 sm:py-11"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--green)]">
            Project workspace
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Project planner
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--muted)]">
            Shape your idea into a clear plan. Add the details you know, then
            save a project file you can continue later.
          </p>
        </section>
        <div hidden={ready}>
          <TokenSettings />
        </div>
        <div id="planner">
          <PlannerForm ready={ready} onReadyChange={setReady} />
        </div>
      </div>
    </main>
  );
}
