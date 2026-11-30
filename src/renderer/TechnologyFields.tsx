import type { Project } from "@core/project";
import { supportedOsSchema } from "@core/project";
import {
  applyLanguagePreset,
  getLanguagePreset,
  languagePresetNames,
} from "@core/language-presets";
import { secondaryButton, TextField, TextList } from "@/PlannerFields";
import { technologyPresets } from "@/technology-presets";

type Stack = NonNullable<Project["technology"]>["stack"];

const textFields = [
  ["runtime", "Runtime"],
  ["packageManager", "Package manager"],
] as const;

const languageLabels = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  rust: "Rust",
  go: "Go",
  java: "Java",
  kotlin: "Kotlin",
  "c#": "C#",
  c: "C",
  "c++": "C++",
  swift: "Swift",
  dart: "Dart",
  ruby: "Ruby",
  php: "PHP",
};
const runtimeLabels = { node: "Node.js" };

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
  const languagePreset = getLanguagePreset(stack.language);
  const libraryPresets = languagePreset
    ? [...languagePreset.libraries, ...languagePreset.extraLibraries]
    : technologyPresets.library;
  const toolPresets = [
    ...new Set([...(languagePreset?.tools ?? []), ...technologyPresets.tool]),
  ];
  const showSecondaryRuntime =
    stack.language?.trim().toLowerCase() === "php" ||
    Boolean(stack.secondaryRuntime);

  return (
    <>
      <div>
        <h2 className="text-lg font-semibold text-[var(--ink)]">
          Technology stack
        </h2>
        <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
          Choose the technologies and project files your package needs.
        </p>
      </div>
      <p className="rounded-xl bg-[var(--mint)] px-4 py-3 text-sm leading-6 text-[var(--green-dark)]">
        Choose a suggestion or enter a custom value.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Language"
          value={stack.language}
          presets={languagePresetNames}
          presetLabels={languageLabels}
          onChange={(language) => onChange({ ...stack, language })}
          onPresetChange={(language) =>
            onChange(applyLanguagePreset(stack, language))
          }
        />
        {textFields.map(([key, label]) => (
          <TextField
            key={key}
            label={label}
            value={stack[key]}
            presets={languagePreset?.[key] ?? technologyPresets[key]}
            presetLabels={key === "runtime" ? runtimeLabels : undefined}
            onChange={(value) => onChange({ ...stack, [key]: value })}
          />
        ))}
        {showSecondaryRuntime && (
          <TextField
            label="Secondary runtime (optional)"
            value={stack.secondaryRuntime}
            presets={["node"]}
            presetLabels={runtimeLabels}
            onChange={(secondaryRuntime) =>
              onChange({
                ...stack,
                secondaryRuntime: secondaryRuntime || undefined,
              })
            }
          />
        )}
        <TextField
          label="Framework"
          value={stack.framework ?? undefined}
          presets={languagePreset?.framework ?? technologyPresets.framework}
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
        presets={toolPresets}
        onChange={(tools) => onChange({ ...stack, tools })}
      />
      <TextList
        label="Platforms"
        itemLabel="Platform"
        values={stack.platforms}
        presets={technologyPresets.platform}
        onChange={(platforms) => onChange({ ...stack, platforms })}
      />
      <fieldset className="rounded-xl border border-[var(--line)] bg-[var(--canvas)]/70 p-4">
        <legend className="mb-2 px-1 text-sm font-semibold text-[var(--ink)]">
          Supported operating systems
        </legend>
        <div className="flex flex-wrap gap-x-5 gap-y-3">
          {supportedOsSchema.options.map((os) => (
            <label
              key={os}
              className="flex items-center gap-2.5 text-sm text-[var(--ink)]"
            >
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
        </div>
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
            className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--canvas)]/45 p-5"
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
              presets={libraryPresets}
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
              className={`${secondaryButton} text-red-700 hover:border-red-200 hover:bg-red-50`}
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
        + Add package
      </button>
      <TextField
        label="Directory structure (JSON)"
        hint='Describe files and folders as JSON. Example: [{"type":"file","name":"README.md"}].'
        value={
          directoryText ?? JSON.stringify(stack.directoryStructure, null, 2)
        }
        onChange={onDirectoryChange}
        multiline
      />
    </>
  );
}
