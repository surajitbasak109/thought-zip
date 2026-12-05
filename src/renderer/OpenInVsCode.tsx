import { useState } from "react";
import { openInVsCodeResultSchema } from "@core/project-files";
import { secondaryButton } from "@/PlannerFields";

const messages = {
  opened: "Opened the folder in VS Code.",
  missing:
    "VS Code’s code command wasn’t found. Make sure it’s installed and on your PATH.",
  "invalid-folder": "Choose an existing project folder.",
  failed:
    "Couldn’t open VS Code. Try opening the folder from VS Code directly.",
};

export function OpenInVsCode({ disabled }: { disabled: boolean }) {
  const [opening, setOpening] = useState(false);
  const [result, setResult] = useState<keyof typeof messages | null>(null);

  async function open() {
    setOpening(true);
    setResult(null);
    try {
      setResult(
        openInVsCodeResultSchema.parse(await window.thoughtzip.openInVsCode()),
      );
    } catch {
      setResult("failed");
    } finally {
      setOpening(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={secondaryButton}
        disabled={disabled || opening}
        onClick={open}
      >
        {opening ? "Opening VS Code…" : "Open in VS Code"}
      </button>
      {result && (
        <p
          role={result === "opened" ? "status" : "alert"}
          className={
            result === "opened"
              ? "min-w-0 text-sm text-[var(--green-dark)]"
              : "min-w-0 text-sm text-red-700"
          }
        >
          {messages[result]}
        </p>
      )}
    </>
  );
}
