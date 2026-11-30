import { useId, type ReactNode } from "react";
import type { Project } from "@core/project";

const fieldStyle =
  "mt-1.5 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-normal outline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700 aria-invalid:border-red-600";

export const secondaryButton =
  "rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-800 outline-offset-2 enabled:hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-60";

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
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-stone-600">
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
            className="mt-1.5 max-w-full rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm outline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-60"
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
    <details className="rounded-xl border border-stone-200 bg-white shadow-sm">
      <summary className="cursor-pointer rounded-xl px-5 py-4 font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700">
        {title}
      </summary>
      <div className="space-y-4 border-t border-stone-100 px-5 py-5">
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
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-semibold">{label}</legend>
      {values.map((value, index) => {
        const name = `${itemLabel} ${index + 1}`;
        return (
          <div key={index} className="flex items-end gap-2">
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
              className={secondaryButton}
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
        Add {itemLabel.toLowerCase()}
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
