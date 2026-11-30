import type { ConversationExportFormat } from "@core/project-files";
import { secondaryButton } from "@/PlannerFields";

const formats: Array<{ value: ConversationExportFormat; label: string }> = [
  { value: "json", label: "JSON" },
  { value: "xml", label: "XML" },
  { value: "html", label: "HTML" },
  { value: "pdf", label: "PDF" },
];

export function ConversationExports({
  pending,
  onExport,
}: {
  pending: boolean;
  onExport: (format: ConversationExportFormat) => void;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)]/55 p-4">
      <p className="text-sm font-semibold text-[var(--ink)]">
        Export conversations
      </p>
      <div className="flex flex-wrap gap-2">
        {formats.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className={secondaryButton}
            disabled={pending}
            onClick={() => onExport(value)}
          >
            {pending ? "Exporting…" : `Export ${label}`}
          </button>
        ))}
      </div>
    </div>
  );
}
