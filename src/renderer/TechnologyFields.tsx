import type { Project } from "@core/project";
import { supportedOsSchema } from "@core/project";
import { secondaryButton, TextField, TextList } from "@/PlannerFields";
import { technologyPresets } from "@/technology-presets";

type Stack = NonNullable<Project["technology"]>["stack"];

const textFields = [
  ["language", "Language"],
  ["runtime", "Runtime"],
  ["packageManager", "Package manager"],
] as const;

const operatingSystemLabels = {
  windows11: "Windows 11",
  linux: "Linux",
  mac: "macOS",
};

export function TechnologyFields({
  stack,
  onChange,
  directoryText,
  onDirectoryChange,
}: {
  stack: Stack;
  onChange: (stack: Stack) => void;
  directoryText: string | null;
  onDirectoryChange: (text: string) => void;
}) {
  const packages = stack.packages ?? [];
  const selectedOs = stack.supportedOs ?? [];

  return (
    <>
      <p className="text-sm text-stone-600">
        Choose a preset or enter your own value.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {textFields.map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            value={stack[key]}
            presets={technologyPresets[key]}
            onChange={(value) => onChange({ ...stack, [key]: value })}
          />
        ))}
        <TextField
          label="Framework"
          value={stack.framework ?? undefined}
          presets={technologyPresets.framework}
          disabled={stack.framework === null}
          onChange={(framework) => onChange({ ...stack, framework })}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={stack.framework === null}
          onChange={(event) =>
            onChange({
              ...stack,
              framework: event.target.checked ? null : undefined,
            })
          }
        />
        No framework
      </label>
      <TextList
        label="Tools"
        itemLabel="Tool"
        values={stack.tools}
        presets={technologyPresets.tool}
        onChange={(tools) => onChange({ ...stack, tools })}
      />
      <TextList
        label="Platforms"
        itemLabel="Platform"
        values={stack.platforms}
        presets={technologyPresets.platform}
        onChange={(platforms) => onChange({ ...stack, platforms })}
      />
      <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
        <legend className="mb-1 text-sm font-semibold">
          Supported operating systems
        </legend>
        {supportedOsSchema.options.map((os) => (
          <label key={os} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={selectedOs.includes(os)}
              onChange={(event) =>
                onChange({
                  ...stack,
                  supportedOs: event.target.checked
                    ? [...selectedOs, os]
                    : selectedOs.filter((value) => value !== os),
                })
              }
            />
            {operatingSystemLabels[os]}
          </label>
        ))}
      </fieldset>
      {packages.map((entry, index) => {
        function update(next: (typeof packages)[number]) {
          onChange({
            ...stack,
            packages: packages.map((item, i) => (i === index ? next : item)),
          });
        }
        return (
          <fieldset
            key={index}
            className="space-y-3 rounded-lg border border-stone-200 p-4"
          >
            <legend className="px-1 text-sm font-semibold">
              Package {index + 1}
            </legend>
            <TextField
              label="Package name"
              value={entry.name}
              presets={technologyPresets.packageName}
              onChange={(name) => update({ ...entry, name })}
              required
            />
            <TextList
              label="Libraries"
              itemLabel="Library"
              values={entry.libs}
              presets={technologyPresets.library}
              onChange={(libs) => update({ ...entry, libs })}
            />
            <TextList
              label="Plugins"
              itemLabel="Plugin"
              values={entry.plugins}
              presets={technologyPresets.plugin}
              onChange={(plugins) => update({ ...entry, plugins })}
            />
            <button
              type="button"
              className={secondaryButton}
              onClick={() =>
                onChange({
                  ...stack,
                  packages: packages.filter((_, i) => i !== index),
                })
              }
            >
              Remove package
            </button>
          </fieldset>
        );
      })}
      <button
        type="button"
        className={secondaryButton}
        onClick={() =>
          onChange({
            ...stack,
            packages: [...packages, { name: "", libs: [], plugins: [] }],
          })
        }
      >
        Add package
      </button>
      <TextField
        label="Directory structure (JSON)"
        hint='Use an array of file and directory entries. For example, [{"type":"file","name":"README.md"}].'
        value={
          directoryText ?? JSON.stringify(stack.directoryStructure, null, 2)
        }
        onChange={onDirectoryChange}
        multiline
      />
    </>
  );
}
