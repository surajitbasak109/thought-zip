import { useRef, useState, type FormEvent } from "react";
import { openProjectResultSchema } from "@core/project-files";
import type { ConversationExportFormat } from "@core/project-files";
import { onboardingFileKinds } from "@core/project";
import {
  createDefaultProject,
  createProjectPreview,
  projectSchema,
  type Project,
} from "@core/project";
import {
  PlannerToolbar,
  type PlannerAction,
  type PlannerFeedback,
} from "@/PlannerToolbar";
import { ReadyScreen } from "@/ReadyScreen";
import { PlannerProjectFields } from "@/PlannerProjectFields";

export function PlannerForm({
  ready,
  onReadyChange,
}: {
  ready: boolean;
  onReadyChange: (ready: boolean) => void;
}) {
  const [project, setProject] = useState<Project>(() =>
    createDefaultProject(""),
  );
  const [directoryText, setDirectoryText] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [openedProject, setOpenedProject] = useState(0);
  const [pending, setPending] = useState<PlannerAction | null>(null);
  const [feedback, setFeedback] = useState<PlannerFeedback | null>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);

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

  function review() {
    if (!validatedProject()) return;
    setFeedback(null);
    onReadyChange(true);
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
      setOpenedProject((current) => current + 1);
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
    <>
      <form className="mt-8" hidden={ready} noValidate onSubmit={save}>
        <PlannerToolbar
          pending={pending}
          feedback={ready ? null : feedback}
          reviewButton={reviewButton}
          onOpen={open}
          onReview={review}
        />
        <PlannerProjectFields
          project={project}
          openedProject={openedProject}
          update={update}
          directoryText={directoryText}
          onDirectoryChange={(text) => {
            setDirectoryText(text);
            changed();
          }}
          invalidTopic={feedback?.kind === "invalid-topic"}
          disabled={pending !== null}
          importing={pending === "import"}
          exporting={pending === "export"}
          pickOnboardingFile={pickOnboardingFile}
          importConversations={importConversations}
          exportConversations={exportConversations}
        />
      </form>
      {ready && (
        <ReadyScreen
          topicName={project.topicName.trim()}
          hasConversations={(project.assistantConversations ?? []).some(
            (text) => text.trim(),
          )}
          pending={pending}
          feedback={feedback}
          onGenerate={generateZip}
          onExport={exportConversations}
          onBack={() => {
            setFeedback(null);
            onReadyChange(false);
            requestAnimationFrame(() => reviewButton.current?.focus());
          }}
        />
      )}
    </>
  );
}
