import { XMLParser } from "fast-xml-parser";
import { expect, test } from "vitest";
import { createDefaultProject } from "../../src/core/project.js";
import {
  exportConversations,
  generateProjectFiles,
} from "../../src/core/project-generator.js";

test("generates the full project tree in both ZIP layouts", () => {
  const project = createDefaultProject("Garden Planner");
  const folderLayout = generateProjectFiles(project, "project-folder");
  const directoryLayout = generateProjectFiles(project, "current-directory");

  expect(folderLayout.map((file) => file.relativePath)).toContain(
    "garden-planner/project.json",
  );
  expect(folderLayout.map((file) => file.relativePath)).toContain(
    "garden-planner/src/index.js",
  );
  expect(folderLayout.map((file) => file.relativePath)).toContain(
    "garden-planner/docs/idea.md",
  );
  expect(directoryLayout.map((file) => file.relativePath)).toContain(
    "project.json",
  );
  expect(directoryLayout.map((file) => file.relativePath)).toContain(
    "src/index.js",
  );
  expect(
    directoryLayout.every((file) => !file.relativePath.startsWith("/")),
  ).toBe(true);
});

test("onboarding attachments replace the generated plan and stay out of JSON", () => {
  const project = createDefaultProject("Garden Planner");
  project.onboarding = {
    existingPlan: {
      selected: true,
      filename: "personal-plan.md",
      content: "# My plan\n",
    },
  };
  const files = generateProjectFiles(project, "current-directory");
  expect(files.find((file) => file.relativePath === "PLAN.md")?.content).toBe(
    "# My plan\n",
  );
  const projectJson = JSON.parse(
    files.find((file) => file.relativePath === "project.json")!.content,
  );
  expect(projectJson.onboarding.existingPlan).toEqual({
    selected: true,
    filename: "personal-plan.md",
  });
  expect(JSON.stringify(projectJson)).not.toContain("My plan");
});

test("conversation exports preserve text and escape HTML and XML", () => {
  const conversations = [
    "User: <script>alert('hi')</script>\nAssistant: & hello",
  ];
  const html = exportConversations(conversations, "html");
  const xml = exportConversations(conversations, "xml");
  const json = JSON.parse(exportConversations(conversations, "json"));

  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(json.conversations[0].text).toBe(conversations[0]);
  expect(new XMLParser().parse(xml).conversations.conversation["#text"]).toBe(
    conversations[0],
  );
});

test("rejects invalid project paths and selected attachments without content", () => {
  const unsafe = createDefaultProject("Garden Planner");
  unsafe.technology!.stack.directoryStructure = [
    { type: "file", name: "../escape.js" },
  ];
  expect(() => generateProjectFiles(unsafe, "project-folder")).toThrow();

  const missingAttachment = createDefaultProject("Garden Planner");
  missingAttachment.onboarding = {
    agentsInstructions: { selected: true, filename: "AGENTS.md" },
  };
  expect(() =>
    generateProjectFiles(missingAttachment, "project-folder"),
  ).toThrow("Choose the missing onboarding files before generating.");
});
