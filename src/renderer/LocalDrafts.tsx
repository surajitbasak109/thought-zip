import { useId, useState } from "react";
import {
  draftContextSchema,
  localDraftPreviewSchema,
  type DraftContext,
  type LocalDraftPreview,
} from "@core/local-drafts";
import { PlannerSection, secondaryButton } from "@/PlannerFields";

export function LocalDrafts({ context }: { context: DraftContext }) {
  const modelId = useId();
  const previewHeadingId = useId();
  const [models, setModels] = useState<string[]>();
  const [model, setModel] = useState("");
  const [preview, setPreview] = useState<
    (LocalDraftPreview & { topic: string }) | null
  >(null);
  const [pending, setPending] = useState<"list" | "generate" | "save" | null>(
    null,
  );
  const [error, setError] = useState("");
  const [savedFile, setSavedFile] = useState("");

  async function findModels() {
    setPending("list");
    setError("");
    try {
      const installed = await window.thoughtzip.listDraftModels();
      setModels(installed);
      setModel(installed.includes(model) ? model : (installed[0] ?? ""));
    } catch {
      setModels(undefined);
      setModel("");
      setError(
        "Couldn’t list models. Start Ollama on this computer and try again.",
      );
    } finally {
      setPending(null);
    }
  }

  async function generate() {
    const parsed = draftContextSchema.safeParse(context);
    if (!parsed.success) {
      setError(
        context.topicName.trim()
          ? "Shorten the topic name or idea notes before generating a draft."
          : "Enter a topic name before generating a draft.",
      );
      return;
    }
    setPending("generate");
    setSavedFile("");
    setError("");
    setPreview(null);
    try {
      const draft = localDraftPreviewSchema.parse(
        await window.thoughtzip.generateLocalDraft({
          model,
          context: parsed.data,
        }),
      );
      setPreview({ ...draft, topic: parsed.data.topicName });
    } catch {
      setError(
        "Couldn’t generate a draft. Check that Ollama is running and the selected model is still installed.",
      );
    } finally {
      setPending(null);
    }
  }

  async function approve() {
    if (!preview) return;
    setPending("save");
    setError("");
    try {
      const filename = await window.thoughtzip.saveLocalDraft(preview.id);
      if (filename) {
        setSavedFile(filename);
        setPreview(null);
      }
    } catch {
      setError("Couldn’t save the draft. Try another location.");
    } finally {
      setPending(null);
    }
  }

  return (
    <PlannerSection title="Local AI draft">
      <p className="text-sm leading-6 text-[var(--muted)]">
        Use a model already installed in Ollama to draft a Markdown plan from
        your topic name and idea notes.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        {models && models.length > 0 && (
          <div className="min-w-0 w-full sm:w-auto sm:max-w-md">
            <label htmlFor={modelId} className="block text-sm font-semibold">
              Ollama model
            </label>
            <select
              id={modelId}
              value={model}
              disabled={pending !== null}
              onChange={(event) => setModel(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--line)] bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
            >
              {models.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
        )}
        <button
          type="button"
          className={secondaryButton}
          disabled={pending !== null}
          onClick={findModels}
        >
          {pending === "list"
            ? "Finding models…"
            : models
              ? "Refresh models"
              : "Find local models"}
        </button>
        {model && (
          <button
            type="button"
            className={secondaryButton}
            disabled={pending !== null}
            onClick={generate}
          >
            {pending === "generate" ? "Generating draft…" : "Generate draft"}
          </button>
        )}
      </div>
      {models?.length === 0 && (
        <p role="status" className="text-sm text-[var(--muted)]">
          No local text models found. Install a model in Ollama, then refresh.
        </p>
      )}
      {pending === "generate" && (
        <p role="status" className="text-sm text-[var(--muted)]">
          Waiting for Ollama. The first draft may take a few minutes while the
          model loads.
        </p>
      )}
      {preview && (
        <section
          aria-labelledby={previewHeadingId}
          className="min-w-0 space-y-3"
        >
          <h3
            id={previewHeadingId}
            className="text-sm font-semibold break-words"
          >
            Draft for {preview.topic}
          </h3>
          <pre
            tabIndex={0}
            className="max-h-96 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--canvas)] p-4 text-sm leading-6 whitespace-pre-wrap break-words focus-visible:outline-2 focus-visible:outline-[var(--focus)]"
          >
            {preview.markdown}
          </pre>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={secondaryButton}
              disabled={pending !== null}
              onClick={approve}
            >
              {pending === "save" ? "Saving draft…" : "Approve and save draft"}
            </button>
            <button
              type="button"
              className={secondaryButton}
              disabled={pending !== null}
              onClick={() => {
                setPreview(null);
                setError("");
              }}
            >
              Discard preview
            </button>
          </div>
        </section>
      )}
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {savedFile && (
        <p role="status" className="text-sm text-[var(--green-dark)]">
          Saved {savedFile}.
        </p>
      )}
    </PlannerSection>
  );
}
