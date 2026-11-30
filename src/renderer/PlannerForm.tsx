import { useState, type FormEvent } from "react";
import { openProjectResultSchema } from "@core/project-files";
import type { ConversationExportFormat } from "@core/project-files";
import { onboardingFileKinds } from "@core/project";
import { OnboardingFields } from "@/OnboardingFields";
import {
  createDefaultProject,
  createProjectPreview,
  projectSchema,
  type Project,
} from "@core/project";
import {
  CatalogFields,
  IdeaFields,
  PlannerSection,
  secondaryButton,
  TextField,
  TextList,
} from "@/PlannerFields";
import { TechnologyFields } from "@/TechnologyFields";
import { RequirementsReference } from "@/RequirementsReference";
import { ConversationExports } from "@/ConversationExports";

export function PlannerForm() {
  const [project, setProject] = useState<Project>(() =>
    createDefaultProject(""),
  );
  const [directoryText, setDirectoryText] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<
    "save" | "open" | "import" | "zip" | "export" | null
  >(null);
  const [feedback, setFeedback] = useState<{
    kind: "invalid-topic" | "error" | "success";
    text: string;
  } | null>(null);

  function changed() {
    setDirty(true);
    setFeedback(null);
  }

  function update(changes: Partial<Project>) {
    setProject((current) => ({ ...current, ...changes }));
    changed();
  }

  function validatedProject() {
    let candidate: unknown = project;
    if (directoryText !== null) {
      try {
        const directoryStructure: unknown = directoryText.trim()
          ? JSON.parse(directoryText)
          : undefined;
        candidate = {
          ...project,
          technology: {
            stack: { ...project.technology?.stack, directoryStructure },
          },
        };
      } catch {
        setFeedback({
          kind: "error",
          text: "Enter valid JSON for the directory structure.",
        });
        return null;
      }
    }

    const parsed = projectSchema.safeParse(candidate);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      if (issue.path[0] === "topicName") {
        setFeedback({ kind: "invalid-topic", text: "Enter a topic name." });
      } else if (issue.path[0] === "productCatalog") {
        setFeedback({ kind: "error", text: "Enter a name for each product." });
      } else if (issue.path[2] === "packages") {
        setFeedback({ kind: "error", text: "Enter a name for each package." });
      } else {
        setFeedback({
          kind: "error",
          text: "Check the directory structure. Use file and directory entries with single names and no parent paths.",
        });
      }
      return null;
    }
    return parsed.data;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const candidate = validatedProject();
    if (!candidate) return;

    setPending("save");
    setFeedback(null);
    try {
      const projectToSave: Project = {
        ...candidate,
        onboarding: project.onboarding,
      };
      const filename = await window.thoughtzip.saveProject(projectToSave);
      if (filename) {
        setProject(projectToSave);
        setDirectoryText(null);
        setDirty(false);
        setFeedback({ kind: "success", text: `Saved ${filename}.` });
      }
    } catch {
      setFeedback({
        kind: "error",
        text: "Couldn’t save the project. Try saving to another location.",
      });
    } finally {
      setPending(null);
    }
  }

  async function generateZip() {
    const candidate = validatedProject();
    if (!candidate) return;
    setPending("zip");
    setFeedback(null);
    try {
      const filename = await window.thoughtzip.generateProjectZip({
        ...candidate,
        onboarding: project.onboarding,
      });
      if (filename) {
        setDirectoryText(null);
        setDirty(false);
        setFeedback({ kind: "success", text: `Created ${filename}.` });
      }
    } catch {
      setFeedback({
        kind: "error",
        text: "Couldn’t generate the project ZIP.",
      });
    } finally {
      setPending(null);
    }
  }

  async function exportConversations(format: ConversationExportFormat) {
    setPending("export");
    setFeedback(null);
    try {
      const filename = await window.thoughtzip.exportConversations(
        project.assistantConversations ?? [],
        format,
      );
      if (filename) {
        setFeedback({ kind: "success", text: `Exported ${filename}.` });
      }
    } catch {
      setFeedback({
        kind: "error",
        text: "Couldn’t export the conversations.",
      });
    } finally {
      setPending(null);
    }
  }

  async function open() {
    setPending("open");
    setFeedback(null);
    try {
      const result = openProjectResultSchema.parse(
        await window.thoughtzip.openProject(dirty),
      );
      if (!result) {
        return;
      }
      if ("error" in result) {
        setFeedback({
          kind: "error",
          text:
            result.error === "invalid"
              ? "This file isn’t a valid Thoughtzip project."
              : "Couldn’t read the project file.",
        });
        return;
      }

      setProject(createProjectPreview(result.project));
      setDirectoryText(null);
      setDirty(false);
      setFeedback({ kind: "success", text: `Opened ${result.filename}.` });
    } catch {
      setFeedback({ kind: "error", text: "Couldn’t open the project." });
    } finally {
      setPending(null);
    }
  }

  async function importConversations() {
    setPending("import");
    setFeedback(null);
    try {
      const imported = await window.thoughtzip.importConversations();
      if (imported.length > 0) {
        update({
          assistantConversations: [
            ...(project.assistantConversations ?? []),
            ...imported,
          ],
        });
      }
    } catch {
      setFeedback({
        kind: "error",
        text: "Couldn’t import the conversations. Choose nonempty UTF-8 text files.",
      });
    } finally {
      setPending(null);
    }
  }

  async function pickOnboardingFile(
    kind: (typeof onboardingFileKinds)[number],
  ) {
    try {
      const selected = await window.thoughtzip.pickOnboardingFile(kind);
      if (!selected) return;
      update({
        onboarding: {
          ...project.onboarding,
          [kind]: { selected: true, ...selected },
        },
      });
    } catch {
      setFeedback({
        kind: "error",
        text: "Couldn’t read that file. Choose a nonempty UTF-8 text or Markdown file.",
      });
    }
  }

  return (
    <form className="mt-8" noValidate onSubmit={save}>
      <div className="sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--canvas)]/95 px-4 py-3 shadow-[0_6px_24px_-18px_rgba(25,52,45,0.5)] backdrop-blur sm:mx-0 sm:px-5">
        <button
          type="button"
          disabled={pending !== null}
          className={secondaryButton}
          onClick={open}
        >
          {pending === "open" ? "Opening…" : "Open project"}
        </button>
        <button
          type="button"
          disabled={pending !== null}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--green-dark)] px-5 text-sm font-semibold text-white shadow-sm outline-offset-2 transition hover:bg-[var(--green)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
          onClick={generateZip}
        >
          {pending === "zip" ? "Generating…" : "Generate ZIP"}
        </button>
        <button
          type="submit"
          disabled={pending !== null}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--green)] px-6 text-sm font-semibold text-white shadow-[0_4px_12px_-5px_rgba(16,88,61,0.75)] outline-offset-2 transition hover:bg-[var(--green-dark)] focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
        >
          {pending === "save" ? "Saving…" : "Save"}
        </button>
        {feedback && (
          <p
            id="planner-feedback"
            role={feedback.kind === "success" ? "status" : "alert"}
            className={
              feedback.kind === "success"
                ? "min-w-0 text-sm font-medium break-words text-[var(--green-dark)]"
                : "min-w-0 text-sm font-medium text-red-700"
            }
          >
            {feedback.text}
          </p>
        )}
      </div>
      <fieldset disabled={pending !== null} className="mt-6 min-w-0 space-y-4">
        <div className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-7">
          <TextField
            label="Topic name"
            value={project.topicName}
            required
            errorId={
              feedback?.kind === "invalid-topic"
                ? "planner-feedback"
                : undefined
            }
            onChange={(topicName) => update({ topicName })}
          />
        </div>
        <PlannerSection title="Idea">
          <IdeaFields
            idea={project.idea ?? {}}
            onChange={(idea) => update({ idea })}
          />
        </PlannerSection>
        <PlannerSection title="Onboarding files">
          <OnboardingFields
            onboarding={project.onboarding ?? {}}
            onToggle={(kind, selected) => {
              if (!selected) {
                const onboarding = { ...project.onboarding };
                delete onboarding[kind];
                update({ onboarding });
                return;
              }
              update({
                onboarding: {
                  ...project.onboarding,
                  [kind]: {
                    selected: true,
                    filename: project.onboarding?.[kind]?.filename,
                    content: project.onboarding?.[kind]?.content,
                  },
                },
              });
            }}
            onChoose={pickOnboardingFile}
          />
        </PlannerSection>
        <PlannerSection title="Requirements">
          <TechnologyFields
            stack={project.technology?.stack ?? {}}
            onChange={(stack) => update({ technology: { stack } })}
            directoryText={directoryText}
            onDirectoryChange={(text) => {
              setDirectoryText(text);
              changed();
            }}
          />
          <RequirementsReference project={project} />
        </PlannerSection>
        <PlannerSection title="Product catalog">
          <CatalogFields
            products={project.productCatalog ?? []}
            onChange={(productCatalog) => update({ productCatalog })}
          />
        </PlannerSection>
        <PlannerSection title="Assistant conversations">
          <button
            type="button"
            className={secondaryButton}
            onClick={importConversations}
          >
            {pending === "import" ? "Importing…" : "Import text files"}
          </button>
          <TextList
            label="Conversations"
            itemLabel="Conversation"
            values={project.assistantConversations}
            onChange={(assistantConversations) =>
              update({ assistantConversations })
            }
            multiline
          />
          {(project.assistantConversations ?? []).some((text) =>
            text.trim(),
          ) && (
            <ConversationExports
              pending={pending === "export"}
              onExport={exportConversations}
            />
          )}
        </PlannerSection>
      </fieldset>
    </form>
  );
}
