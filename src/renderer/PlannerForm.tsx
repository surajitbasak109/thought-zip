import { useState, type FormEvent } from "react";
import { PROJECT_SCHEMA_VERSION, projectSchema } from "@core/project";

export function PlannerForm() {
  const [topicName, setTopicName] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: "invalid" | "error" | "saved";
    text: string;
  } | null>(null);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const project = projectSchema.safeParse({
      schemaVersion: PROJECT_SCHEMA_VERSION,
      topicName,
    });
    if (!project.success) {
      setFeedback({ kind: "invalid", text: "Enter a topic name." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const filename = await window.thoughtzip.saveProject(project.data);
      if (filename) {
        setFeedback({ kind: "saved", text: `Saved ${filename}.` });
      }
    } catch {
      setFeedback({
        kind: "error",
        text: "Couldn’t save the project. Try saving to another location.",
      });
    } finally {
      setSaving(false);
    }
  }

  const invalid = feedback?.kind === "invalid";

  return (
    <form
      className="mt-7 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8"
      noValidate
      onSubmit={save}
    >
      <label htmlFor="topic-name" className="block text-sm font-semibold">
        Topic name
      </label>
      <input
        id="topic-name"
        name="topicName"
        required
        disabled={saving}
        aria-invalid={invalid}
        aria-describedby={invalid ? "planner-feedback" : undefined}
        value={topicName}
        onChange={(event) => {
          setTopicName(event.target.value);
          setFeedback(null);
        }}
        className="mt-2 w-full rounded-lg border border-stone-300 px-3 py-2.5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700 aria-invalid:border-red-600"
      />
      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white outline-offset-2 enabled:hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {feedback && (
          <p
            id="planner-feedback"
            role={feedback.kind === "saved" ? "status" : "alert"}
            className={
              feedback.kind === "saved"
                ? "text-sm break-all text-teal-800"
                : "text-sm text-red-700"
            }
          >
            {feedback.text}
          </p>
        )}
      </div>
    </form>
  );
}
