import { useId, type ReactNode } from "react";
import type { Project } from "@core/project";

const fieldStyle =
  "mt-2 block min-h-12 w-full rounded-xl border border-[var(--line)] bg-white px-4 py-3 text-[0.96rem] font-normal leading-6 text-[var(--ink)] shadow-[0_1px_2px_rgba(25,52,45,0.04)] outline-offset-2 transition-[border-color,box-shadow] placeholder:text-stone-400 hover:border-stone-400 focus:border-[var(--focus)] focus:outline-none focus:ring-4 focus:ring-emerald-800/10 aria-invalid:border-red-500 aria-invalid:ring-4 aria-invalid:ring-red-500/10 disabled:bg-stone-50";

export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--line)] bg-white px-4 py-2 text-sm font-semibold text-[var(--ink)] shadow-sm outline-offset-2 transition hover:border-stone-400 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-55";

export function TextField({
  label,
  value,
  onChange,
  multiline = false,
  required = false,
  disabled = false,
  errorId,
  hint,
  presets,
  presetLabels,
  onPresetChange = onChange,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  required?: boolean;
  disabled?: boolean;
  errorId?: string;
  hint?: string;
  presets?: readonly string[];
  presetLabels?: Readonly<Record<string, string>>;
  onPresetChange?: (value: string) => void;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const props = {
    id,
    value: value ?? "",
    required,
    disabled,
    "aria-invalid": Boolean(errorId),
    "aria-describedby":
      [hintId, errorId].filter(Boolean).join(" ") || undefined,
    className: fieldStyle,
  };
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-semibold leading-5 text-[var(--ink)]"
      >
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-1.5 text-sm leading-6 text-[var(--muted)]">
          {hint}
        </p>
      )}
      {multiline ? (
        <textarea
          {...props}
          rows={3}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : presets ? (
        <div className="grid gap-x-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            {...props}
            onChange={(event) => onChange(event.target.value)}
          />
          <select
            aria-label={`Choose a preset for ${label.toLowerCase()}`}
            className="mt-2 min-h-12 max-w-full rounded-xl border border-[var(--line)] bg-[var(--mint)] px-3 text-sm font-medium text-[var(--green-dark)] outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--focus)] disabled:opacity-60"
            disabled={disabled}
            value=""
            onChange={(event) => onPresetChange(event.target.value)}
          >
            <option value="" disabled>
              Choose preset
            </option>
            {presets.map((preset) => (
              <option key={preset} value={preset}>
                {presetLabels?.[preset] ?? preset}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <input {...props} onChange={(event) => onChange(event.target.value)} />
      )}
    </div>
  );
}

export function PlannerSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-2xl border border-[var(--line)] bg-white shadow-[0_4px_18px_-16px_rgba(25,52,45,0.35)] open:border-emerald-900/20">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-4 text-base font-semibold outline-offset-2 transition-colors hover:bg-[var(--mint)]/55 focus-visible:outline-2 focus-visible:outline-[var(--focus)] [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span
          className="grid size-8 place-items-center rounded-full bg-[var(--mint)] text-[var(--green)] transition-transform group-open:rotate-180"
          aria-hidden="true"
        >
          ⌄
        </span>
      </summary>
      <div className="space-y-6 border-t border-[var(--line)]/70 px-5 py-6 sm:px-7">
        {children}
      </div>
    </details>
  );
}

export function TextList({
  label,
  itemLabel,
  values = [],
  onChange,
  multiline,
  presets,
}: {
  label: string;
  itemLabel: string;
  values?: string[];
  onChange: (values: string[]) => void;
  multiline?: boolean;
  presets?: readonly string[];
}) {
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-sm font-semibold text-[var(--ink)]">
        {label}
      </legend>
      {values.map((value, index) => {
        const name = `${itemLabel} ${index + 1}`;
        return (
          <div key={index} className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <TextField
                label={name}
                value={value}
                multiline={multiline}
                presets={presets}
                onChange={(next) =>
                  onChange(values.map((text, i) => (i === index ? next : text)))
                }
              />
            </div>
            <button
              type="button"
              className={`${secondaryButton} mb-px px-3 text-[var(--muted)]`}
              aria-label={`Remove ${name.toLowerCase()}`}
              onClick={() => onChange(values.filter((_, i) => i !== index))}
            >
              Remove
            </button>
          </div>
        );
      })}
      <button
        type="button"
        className={secondaryButton}
        onClick={() => onChange([...values, ""])}
      >
        + Add {itemLabel.toLowerCase()}
      </button>
    </fieldset>
  );
}

const approachFields = [
  ["problem", "Problem"],
  ["hardSolution", "Hard solution"],
  ["mediumSolution", "Medium solution"],
  ["hybridSolution", "Easiest hybrid solution"],
  ["implementationStrategy", "Implementation strategy"],
] as const;

type Idea = NonNullable<Project["idea"]>;

export function IdeaFields({
  idea,
  onChange,
}: {
  idea: Idea;
  onChange: (idea: Idea) => void;
}) {
  return (
    <>
      <TextField
        label="Why the idea came (optional)"
        value={idea.why}
        multiline
        onChange={(why) => onChange({ ...idea, why })}
      />
      <TextField
        label="When the idea came"
        value={idea.when}
        onChange={(when) => onChange({ ...idea, when })}
      />
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold">How the idea came</legend>
        {approachFields.map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            value={idea.how?.[key]}
            multiline
            onChange={(value) =>
              onChange({ ...idea, how: { ...idea.how, [key]: value } })
            }
          />
        ))}
      </fieldset>
    </>
  );
}

type Catalog = NonNullable<Project["productCatalog"]>;

export function CatalogFields({
  products,
  onChange,
}: {
  products: Catalog;
  onChange: (products: Catalog) => void;
}) {
  return (
    <>
      {products.map((product, index) => {
        function update(next: Catalog[number]) {
          onChange(products.map((entry, i) => (i === index ? next : entry)));
        }
        return (
          <fieldset
            key={index}
            className="space-y-3 rounded-lg border border-stone-200 p-4"
          >
            <legend className="px-1 text-sm font-semibold">
              Product {index + 1}
            </legend>
            <TextField
              label="Product name"
              value={product.name}
              onChange={(name) => update({ ...product, name })}
              required
            />
            <TextField
              label="Description"
              value={product.description}
              onChange={(description) => update({ ...product, description })}
              multiline
            />
            <TextList
              label="Features"
              itemLabel="Feature"
              values={product.features}
              onChange={(features) => update({ ...product, features })}
            />
            <TextField
              label="Status"
              value={product.status}
              onChange={(status) => update({ ...product, status })}
            />
            <button
              type="button"
              className={secondaryButton}
              onClick={() => onChange(products.filter((_, i) => i !== index))}
            >
              Remove product
            </button>
          </fieldset>
        );
      })}
      <button
        type="button"
        className={secondaryButton}
        onClick={() => onChange([...products, { name: "" }])}
      >
        Add product
      </button>
    </>
  );
}
