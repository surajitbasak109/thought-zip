import type { Ref } from "react";
import { OpenInVsCode } from "@/OpenInVsCode";
import { secondaryButton } from "@/PlannerFields";

export type PlannerAction = "save" | "open" | "import" | "zip" | "export";
export type PlannerFeedback = {
  kind: "invalid-topic" | "error" | "success";
  text: string;
};

export function PlannerFeedbackMessage({
  feedback,
}: {
  feedback: PlannerFeedback | null;
}) {
  if (!feedback) return null;
  const success = feedback.kind === "success";
  return (
    <p
      id="planner-feedback"
      role={success ? "status" : "alert"}
      className={
        success
          ? "min-w-0 text-sm font-medium break-words text-[var(--green-dark)]"
          : "min-w-0 text-sm font-medium text-red-700"
      }
    >
      {feedback.text}
    </p>
  );
}

export function PlannerToolbar({
  pending,
  feedback,
  reviewButton,
  onOpen,
  onReview,
}: {
  pending: PlannerAction | null;
  feedback: PlannerFeedback | null;
  reviewButton: Ref<HTMLButtonElement>;
  onOpen: () => void;
  onReview: () => void;
}) {
  return (
    <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--canvas)]/95 px-4 py-3 shadow-[0_6px_24px_-18px_rgba(25,52,45,0.5)] backdrop-blur sm:mx-0 sm:px-5">
      <button
        type="button"
        disabled={pending !== null}
        className={secondaryButton}
        onClick={onOpen}
      >
        {pending === "open" ? "Opening…" : "Open project"}
      </button>
      <button
        type="button"
        ref={reviewButton}
        disabled={pending !== null}
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--green-dark)] px-5 text-sm font-semibold text-white shadow-sm outline-offset-2 transition hover:bg-[var(--green)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
        onClick={onReview}
      >
        Review &amp; export
      </button>
      <button
        type="submit"
        disabled={pending !== null}
        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--green)] px-6 text-sm font-semibold text-white shadow-[0_4px_12px_-5px_rgba(16,88,61,0.75)] outline-offset-2 transition hover:bg-[var(--green-dark)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
      >
        {pending === "save" ? "Saving…" : "Save"}
      </button>
      <OpenInVsCode disabled={pending !== null} />
      <PlannerFeedbackMessage feedback={feedback} />
    </div>
  );
}
