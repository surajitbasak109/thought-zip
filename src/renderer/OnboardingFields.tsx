import type { Project, onboardingFileKinds } from "@core/project";
import { secondaryButton } from "@/PlannerFields";

type Onboarding = NonNullable<Project["onboarding"]>;
type FileKind = (typeof onboardingFileKinds)[number];

const fields: Array<{ kind: FileKind; label: string; detail: string }> = [
  {
    kind: "existingPlan",
    label: "Existing project plan",
    detail: "Attach a plan you have already written.",
  },
  {
    kind: "progressDocument",
    label: "Progress document",
    detail: "Include your current progress and next steps.",
  },
  {
    kind: "agentsInstructions",
    label: "AGENTS.md instructions",
    detail: "Include project-specific guidance for coding agents.",
  },
];

export function OnboardingFields({
  onboarding,
  onToggle,
  onChoose,
}: {
  onboarding: Onboarding;
  onToggle: (kind: FileKind, selected: boolean) => void;
  onChoose: (kind: FileKind) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-[var(--muted)]">
        Attach documents that already describe this project. Files are copied
        into the saved project.
      </p>
      {fields.map(({ kind, label, detail }) => {
        const attachment = onboarding[kind];
        return (
          <div
            key={kind}
            className="rounded-2xl border border-[var(--line)] bg-[var(--canvas)]/55 p-4 sm:p-5"
          >
            <label className="flex cursor-pointer items-start gap-3">
              <input
                className="mt-0.5"
                type="checkbox"
                checked={attachment?.selected ?? false}
                onChange={(event) => onToggle(kind, event.target.checked)}
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-[var(--ink)]">
                  {label}
                </span>
                <span className="mt-1 block text-sm leading-6 text-[var(--muted)]">
                  {detail}
                </span>
              </span>
            </label>
            {attachment?.selected && (
              <div className="ml-7 mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => onChoose(kind)}
                >
                  {attachment.filename ? "Choose another file" : "Choose file"}
                </button>
                {attachment.filename ? (
                  <span className="max-w-full break-all text-sm font-medium text-[var(--green-dark)]">
                    {attachment.filename}
                  </span>
                ) : (
                  <span className="text-sm text-[var(--muted)]">
                    Choose a Markdown or text file.
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
