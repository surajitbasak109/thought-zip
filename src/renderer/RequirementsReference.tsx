import { createProjectPreview, type Project } from "@core/project";

export function RequirementsReference({ project }: { project: Project }) {
  const preview = createProjectPreview(project);
  return (
    <div className="space-y-3 border-t border-[var(--line)] pt-5">
      <details className="rounded-xl border border-[var(--line)] bg-[var(--canvas)]/65 p-4">
        <summary className="cursor-pointer font-semibold text-[var(--ink)]">
          Help tree
        </summary>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          Requirements describe what your generated project needs and how its
          files are arranged.
        </p>
        <ul className="mt-3 space-y-2 border-l border-[var(--line)] pl-4 text-sm leading-6">
          <li>
            <strong>Project</strong>
            <ul className="ml-4 list-disc pl-3 text-[var(--muted)]">
              <li>Technology: language, runtime, package manager, framework</li>
              <li>Packages: package names, libraries and plugins</li>
              <li>Tools and platforms describe the project environment</li>
              <li>Supported operating systems list where it should run</li>
              <li>Directory structure describes folders and files to create</li>
            </ul>
          </li>
          <li>
            <strong>Default directory</strong>
            <ul className="ml-4 list-disc pl-3 text-[var(--muted)]">
              <li>README.md</li>
              <li>package.json</li>
              <li>src/</li>
              <li className="ml-4">index.js</li>
            </ul>
          </li>
        </ul>
      </details>
      <details className="rounded-xl border border-[var(--line)] bg-[var(--canvas)]/65 p-4">
        <summary className="cursor-pointer font-semibold text-[var(--ink)]">
          View project JSON
        </summary>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          This preview includes the defaults for unanswered requirements. Enter
          a Topic name before saving the project.
        </p>
        <pre
          aria-label="Project JSON preview"
          className="mt-3 max-h-[32rem] overflow-auto rounded-xl border border-[var(--line)] bg-white p-4 text-xs leading-5 text-[var(--ink)]"
        >
          {JSON.stringify(preview, null, 2)}
        </pre>
      </details>
    </div>
  );
}
