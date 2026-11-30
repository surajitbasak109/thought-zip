import { useState, type FormEvent } from "react";
import { openProjectResultSchema } from "@core/project-files";
import {
  PROJECT_SCHEMA_VERSION,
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

export function PlannerForm() {
  const [project, setProject] = useState<Project>({
    schemaVersion: PROJECT_SCHEMA_VERSION,
    topicName: "",
  });
  const [directoryText, setDirectoryText] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<"save" | "open" | "import" | null>(
    null,
  );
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

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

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
        return;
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
      return;
    }

    setPending("save");
    setFeedback(null);
    try {
      const filename = await window.thoughtzip.saveProject(parsed.data);
      if (filename) {
        setProject(parsed.data);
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

      setProject(result.project);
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

  return (
    <form className="mt-6" noValidate onSubmit={save}>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 shadow-sm">
        <button
          type="button"
          disabled={pending !== null}
          className={secondaryButton}
          onClick={open}
        >
          {pending === "open" ? "Opening…" : "Open project"}
        </button>
        <button
          type="submit"
          disabled={pending !== null}
          className="rounded-lg bg-teal-800 px-4 py-1.5 text-sm font-semibold text-white outline-offset-2 enabled:hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-60"
        >
          {pending === "save" ? "Saving…" : "Save"}
        </button>
        {feedback && (
          <p
            id="planner-feedback"
            role={feedback.kind === "success" ? "status" : "alert"}
            className={
              feedback.kind === "success"
                ? "min-w-0 text-sm break-words text-teal-800"
                : "min-w-0 text-sm text-red-700"
            }
          >
            {feedback.text}
          </p>
        )}
      </div>
      <fieldset disabled={pending !== null} className="mt-5 min-w-0 space-y-3">
        <div className="rounded-xl border border-stone-200 bg-white px-5 py-4 shadow-sm">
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
        <PlannerSection title="Technology stack">
          <TechnologyFields
            stack={project.technology?.stack ?? {}}
            onChange={(stack) => update({ technology: { stack } })}
            directoryText={directoryText}
            onDirectoryChange={(text) => {
              setDirectoryText(text);
              changed();
            }}
          />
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
        </PlannerSection>
      </fieldset>
    </form>
  );
}
