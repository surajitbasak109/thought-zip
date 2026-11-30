import { expect, test } from "vitest";
import {
  collectProjectFiles,
  createDefaultProject,
  createProjectPreview,
  projectSchema,
  type Project,
} from "../../src/core/project.js";

const draft = { schemaVersion: 1, topicName: "Garden planner" } as const;

test("accepts a versioned draft containing only the topic name", () => {
  expect(projectSchema.parse(draft)).toEqual(draft);
});

test("the blank requirements project has valid built-in defaults", () => {
  const defaults = createDefaultProject();
  expect(projectSchema.parse(defaults)).toEqual(defaults);
  expect(defaults.technology?.stack).toMatchObject({
    language: "javascript",
    runtime: "node",
    packageManager: "pnpm",
    framework: null,
    packages: [{ name: "app", libs: [], plugins: [] }],
    tools: ["ESLint", "Prettier"],
    platforms: ["desktop"],
    supportedOs: ["linux"],
    directoryStructure: [
      { type: "file", name: "README.md" },
      { type: "file", name: "package.json" },
      {
        type: "directory",
        name: "src",
        children: [{ type: "file", name: "index.js" }],
      },
    ],
  });
});

test("the project preview fills unanswered defaults and a placeholder topic", () => {
  const preview = createProjectPreview({
    ...draft,
    topicName: " ",
    onboarding: {
      existingPlan: {
        selected: true,
        filename: "PLAN.md",
        content: "Private plan text",
      },
    },
  });
  expect(projectSchema.parse(preview)).toEqual(preview);
  expect(preview.topicName).toBe("Untitled project");
  expect(preview.technology?.stack.runtime).toBe("node");
  expect(preview.onboarding?.existingPlan).toEqual({
    selected: true,
    filename: "PLAN.md",
  });
});

test("preserves planner answers through JSON serialization", () => {
  const project = {
    ...draft,
    topicName: " Garden planner ",
    idea: {
      why: "I wanted to track plantings.",
      when: "Early spring 2026",
      how: {
        problem: "Planting notes are scattered.",
        hardSolution: "Build a calendar engine.",
        mediumSolution: "Use a spreadsheet.",
        hybridSolution: "Combine a local calendar with simple notes.",
        implementationStrategy: "Start with notes and add calendar views.",
      },
    },
    technology: {
      stack: {
        language: "javascript",
        runtime: "node",
        packageManager: "pnpm",
        framework: null,
        packages: [{ name: "app", libs: [], plugins: [] }],
        tools: ["ESLint", "Prettier"],
        platforms: ["desktop"],
        supportedOs: ["windows11", "linux", "mac"],
        directoryStructure: [
          { type: "file", name: "README.md" },
          { type: "file", name: "package.json" },
          {
            type: "directory",
            name: "src",
            children: [
              { type: "file", name: "index.js" },
              {
                type: "directory",
                name: "notes",
                children: [{ type: "file", name: "spring.md" }],
              },
            ],
          },
        ],
      },
    },
    productCatalog: [
      {
        name: "Planting calendar",
        description: "Shows upcoming plantings.",
        features: ["Monthly view", "Planting notes"],
        status: "Planned",
      },
    ],
    assistantConversations: [
      "User: Where should I start?\nAssistant: With notes.",
    ],
  } satisfies Project;

  const fromDisk: unknown = JSON.parse(JSON.stringify(project));
  expect(projectSchema.parse(fromDisk)).toEqual(project);
});

test("accepts a partially answered planner without inserting defaults", () => {
  const project = {
    ...draft,
    idea: { how: { problem: "I need a calendar." } },
    technology: { stack: { runtime: "node" } },
  };
  expect(projectSchema.parse(project)).toEqual(project);
});

test("stores onboarding metadata in JSON and attachments in separate files", () => {
  const project: Project = {
    ...draft,
    onboarding: {
      existingPlan: {
        selected: true,
        filename: "PLAN.md",
        content: "# Plan",
      },
      progressDocument: {
        selected: true,
        filename: "PLAN.md",
        content: "Phase 2",
      },
      agentsInstructions: { selected: false },
    },
  };

  const collected = collectProjectFiles(project);
  expect(collected.project).toEqual({
    ...draft,
    onboarding: {
      existingPlan: { selected: true, filename: "PLAN.md" },
      progressDocument: { selected: true, filename: "PLAN.md" },
      agentsInstructions: { selected: false },
    },
  });
  expect(collected.files).toEqual([
    {
      relativePath: "onboarding/existingPlan/PLAN.md",
      content: "# Plan",
    },
    {
      relativePath: "onboarding/progressDocument/PLAN.md",
      content: "Phase 2",
    },
  ]);
});

test.each([
  { topicName: draft.topicName },
  { ...draft, schemaVersion: 2 },
  { ...draft, topicName: " " },
  { ...draft, technology: { stack: { supportedOs: ["ubuntu"] } } },
  { ...draft, idea: { date: "spring 2026" } },
  { ...draft, productCatalog: [{ name: "Calendar", features: "Notes" }] },
  { ...draft, assistantConversations: [{ content: "Notes" }] },
])("rejects invalid project data %j", (input) => {
  expect(projectSchema.safeParse(input).success).toBe(false);
});

test.each([
  { type: "file", name: "/etc/config" },
  { type: "file", name: "C:\\config" },
  { type: "file", name: "../config" },
  { type: "file", name: "old..config" },
  { type: "file", name: "src/index.js" },
  { type: "file", name: "index.js", children: [] },
  { type: "directory", name: "src" },
])("rejects invalid directory entries %j", (entry) => {
  const project = {
    ...draft,
    technology: {
      stack: {
        directoryStructure: [
          { type: "directory", name: "src", children: [entry] },
        ],
      },
    },
  };
  expect(projectSchema.safeParse(project).success).toBe(false);
});
