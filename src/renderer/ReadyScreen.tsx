import { useEffect, useRef } from "react";
import type { ConversationExportFormat } from "@core/project-files";
import { ConversationExports } from "@/ConversationExports";
import { OpenInVsCode } from "@/OpenInVsCode";
import { secondaryButton } from "@/PlannerFields";
import {
  PlannerFeedbackMessage,
  type PlannerAction,
  type PlannerFeedback,
} from "@/PlannerToolbar";

export function ReadyScreen({
  topicName,
  hasConversations,
  pending,
  feedback,
  onGenerate,
  onExport,
  onBack,
}: {
  topicName: string;
  hasConversations: boolean;
  pending: PlannerAction | null;
  feedback: PlannerFeedback | null;
  onGenerate: () => void;
  onExport: (format: ConversationExportFormat) => void;
  onBack: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const busy = pending !== null;

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <section aria-labelledby="ready-heading" className="space-y-5">
      <button
        type="button"
        className={secondaryButton}
        disabled={busy}
        onClick={onBack}
      >
        Back to planner
      </button>
      <div className="rounded-[2rem] border border-[var(--line)] bg-white/90 p-6 shadow-[0_18px_55px_-36px_rgba(25,52,45,0.35)] sm:p-10">
        <h1
          id="ready-heading"
          ref={heading}
          tabIndex={-1}
          className="text-4xl font-semibold tracking-tight outline-none sm:text-5xl"
        >
          Ready to export
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 break-words text-[var(--muted)]">
          Choose a ZIP layout and save location for{" "}
          <strong className="font-semibold text-[var(--ink)]">
            {topicName}
          </strong>
          .
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={busy}
            onClick={onGenerate}
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--green)] px-6 text-sm font-semibold text-white shadow-sm outline-offset-2 transition hover:bg-[var(--green-dark)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
          >
            {pending === "zip" ? "Generating…" : "Generate ZIP"}
          </button>
          <PlannerFeedbackMessage feedback={feedback} />
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <section
          aria-labelledby="project-tools"
          className="min-w-0 space-y-4 rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 id="project-tools" className="text-lg font-semibold">
            Project tools
          </h2>
          <p className="text-sm leading-6 text-[var(--muted)]">
            Extract the ZIP, then choose the extracted project folder to open it
            in VS Code.
          </p>
          <OpenInVsCode disabled={busy} />
          {hasConversations && (
            <fieldset disabled={busy} className="min-w-0">
              <ConversationExports
                pending={pending === "export"}
                onExport={onExport}
              />
            </fieldset>
          )}
        </section>
        <section
          aria-labelledby="locked-tool"
          className="min-w-0 space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--mint)]/60 p-5 sm:p-6"
        >
          <h2 id="locked-tool" className="text-lg font-semibold">
            Component Builder Generator
          </h2>
          <p className="text-sm leading-6 text-[var(--muted)]">
            This feature is locked.
          </p>
          <button
            type="button"
            disabled
            className="min-h-11 cursor-not-allowed rounded-xl border border-[var(--line)] bg-white/60 px-4 py-2 text-sm font-semibold text-[var(--muted)] disabled:cursor-not-allowed"
          >
            Connect your account
          </button>
        </section>
      </div>
      <figure className="border-l-2 border-[var(--focus)] pl-4 text-sm leading-6 text-[var(--muted)]">
        <blockquote>“Don’t just be a visitor, become an explorer.”</blockquote>
        <figcaption>Surajit Basak</figcaption>
      </figure>
    </section>
  );
}
