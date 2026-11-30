import { XMLBuilder } from "fast-xml-parser";
import { collectProjectFiles, projectSchema, type Project } from "./project.js";
import type { ConversationExportFormat, ZipLayout } from "./project-files.js";

export type { ConversationExportFormat, ZipLayout } from "./project-files.js";

export type GeneratedTextFile = {
  relativePath: string;
  content: string;
};
export function getProjectDirectoryName(project: Project) {
  return toPackageName(project.topicName);
}

function getPackageName(project: Project) {
  const packageName = project.technology?.stack.packages?.[0]?.name;
  return toPackageName(packageName?.trim() || project.topicName);
}
type DirectoryEntry = NonNullable<
  NonNullable<Project["technology"]>["stack"]["directoryStructure"]
>[number];

export function generateProjectFiles(input: unknown, layout: ZipLayout) {
  const project = projectSchema.parse(input);
  for (const attachment of Object.values(project.onboarding ?? {})) {
    if (attachment?.selected && (!attachment.filename || !attachment.content)) {
      throw new Error("Choose the missing onboarding files before generating.");
    }
  }
  const { project: savedProject, files: attachments } =
    collectProjectFiles(project);
  const packageName = getProjectDirectoryName(project);
  const rootDirectory = layout === "project-folder" ? `${packageName}/` : "";
  const files = new Map<string, string>();

  function add(relativePath: string, content: string, replace = false) {
    const path = normalizeZipEntry(relativePath);
    if (!path) throw new Error("Generated a file with an unsafe path.");
    if (files.has(path) && !replace) {
      throw new Error(`The project contains a duplicate file path: ${path}`);
    }
    files.set(path, content);
  }

  add("README.md", createReadme(project));
  add("AGENTS.md", createAgents(project));
  add("PLAN.md", createPlan(project));
  add("PROGRESS.md", createProgress());
  add("package.json", createPackageJson(project, getPackageName(project)));
  add("project.json", `${JSON.stringify(savedProject, null, 2)}\n`);
  add("docs/idea.md", createIdea(project));
  add("docs/product-catalog.md", createProductCatalog(project));

  for (const attachment of attachments) {
    const [, kind, filename] = attachment.relativePath.split("/");
    if (!attachment.content.trim()) continue;
    const generatedPath =
      kind === "existingPlan"
        ? "PLAN.md"
        : kind === "progressDocument"
          ? "PROGRESS.md"
          : kind === "agentsInstructions"
            ? "AGENTS.md"
            : filename;
    add(generatedPath, attachment.content, true);
  }

  const conversations = cleanConversations(
    project.assistantConversations ?? [],
  );
  if (conversations.length > 0) {
    for (const format of ["json", "xml", "html"] as const) {
      add(
        `conversations/conversations.${format}`,
        exportConversations(conversations, format),
      );
    }
  }

  for (const entry of project.technology?.stack.directoryStructure ?? []) {
    addDirectoryEntry(entry, "", add, project.topicName);
  }

  return [...files].map(([relativePath, content]) => ({
    relativePath: `${rootDirectory}${relativePath}`,
    content,
  }));
}

export function cleanConversations(conversations: string[]) {
  return conversations.filter((conversation) => conversation.trim().length > 0);
}

export function exportConversations(
  input: string[],
  format: Exclude<ConversationExportFormat, "pdf">,
) {
  const conversations = cleanConversations(input);
  if (format === "json") {
    return `${JSON.stringify(
      {
        conversations: conversations.map((text, index) => ({
          number: index + 1,
          text,
        })),
      },
      null,
      2,
    )}\n`;
  }
  if (format === "xml") {
    return `${new XMLBuilder({ format: true }).build({
      conversations: {
        conversation: conversations.map((text, index) => ({
          "@_number": index + 1,
          "#text": text,
        })),
      },
    })}\n`;
  }
  return createConversationHtml(conversations);
}

export function createConversationHtml(conversations: string[]) {
  const body = cleanConversations(conversations)
    .map(
      (text, index) =>
        `<article><h2>Conversation ${index + 1}</h2><pre>${escapeHtml(text)}</pre></article>`,
    )
    .join("\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Assistant conversations</title>
  <style>
    body { color: #19342d; font: 16px/1.6 system-ui, sans-serif; margin: 2rem auto; max-width: 52rem; padding: 0 1.25rem; }
    article { border-top: 1px solid #dce6df; padding: 1rem 0; }
    pre { font: inherit; white-space: pre-wrap; overflow-wrap: anywhere; }
  </style>
</head>
<body>
  <h1>Assistant conversations</h1>
  ${body || "<p>No conversations were provided.</p>"}
</body>
</html>
`;
}

function createReadme(project: Project) {
  const stack = project.technology?.stack;
  const packageNames = stack?.packages?.map((item) => item.name).join(", ");
  return `# ${project.topicName.trim()}\n\n${project.idea?.why?.trim() || "A project planned with Thoughtzip."}\n\n## Requirements\n\n- Language: ${stack?.language ?? "JavaScript"}\n- Runtime: ${stack?.runtime ?? "Node.js"}\n- Package manager: ${stack?.packageManager ?? "pnpm"}\n- Framework: ${stack?.framework ?? "None"}\n- Packages: ${packageNames || "app"}\n- Platforms: ${stack?.platforms?.join(", ") || "desktop"}\n\nSee [project.json](./project.json) for the complete plan.\n`;
}

function createAgents(project: Project) {
  const stack = project.technology?.stack;
  return `# Agent instructions\n\n- Follow this project's plan and keep changes focused.\n- Use ${stack?.packageManager || "pnpm"} for package management.\n- Target ${stack?.runtime || "Node.js"}${stack?.language ? ` with ${stack.language}` : ""}.\n- Keep generated files inside this project directory.\n- Do not add network calls unless the project plan requires them.\n`;
}

function createPlan(project: Project) {
  const products = project.productCatalog ?? [];
  const features = products.flatMap((product) => product.features ?? []);
  return `# ${project.topicName.trim()} plan\n\n## Problem\n\n${project.idea?.how?.problem?.trim() || "Describe the problem this project will solve."}\n\n## First steps\n\n${features.length > 0 ? features.map((feature) => `- ${feature}`).join("\n") : "- Define the first useful feature."}\n`;
}

function createProgress() {
  return `# Project progress\n\n## Status\n\n- [ ] Planning\n- [ ] Implementation\n- [ ] Review\n\n## Next step\n\n- Review PLAN.md and choose the first task.\n`;
}

function createPackageJson(project: Project, packageName: string) {
  const dependencies = Object.fromEntries(
    (project.technology?.stack.packages ?? [])
      .flatMap((item) => item.libs)
      .filter((name) => name.trim().length > 0)
      .map((name) => [name, "*"]),
  );
  return `${JSON.stringify(
    {
      name: packageName,
      version: "0.1.0",
      private: true,
      description: project.topicName.trim(),
      ...(Object.keys(dependencies).length > 0 ? { dependencies } : {}),
    },
    null,
    2,
  )}\n`;
}

function createIdea(project: Project) {
  const idea = project.idea;
  return `# Idea\n\n## Why\n\n${idea?.why?.trim() || "Not provided."}\n\n## When\n\n${idea?.when?.trim() || "Not provided."}\n\n## How\n\n### Problem\n\n${idea?.how?.problem?.trim() || "Not provided."}\n\n### Hard solution\n\n${idea?.how?.hardSolution?.trim() || "Not provided."}\n\n### Medium solution\n\n${idea?.how?.mediumSolution?.trim() || "Not provided."}\n\n### Hybrid solution\n\n${idea?.how?.hybridSolution?.trim() || "Not provided."}\n\n### Implementation strategy\n\n${idea?.how?.implementationStrategy?.trim() || "Not provided."}\n`;
}

function createProductCatalog(project: Project) {
  const products = project.productCatalog ?? [];
  if (products.length === 0)
    return "# Product catalog\n\nNo products have been planned yet.\n";
  return `# Product catalog\n\n${products
    .map(
      (product) =>
        `## ${product.name}\n\n${product.description?.trim() || "No description."}\n\n- Status: ${product.status?.trim() || "Planned"}\n${(product.features ?? []).map((feature) => `- ${feature}`).join("\n")}`,
    )
    .join("\n\n")}\n`;
}

function addDirectoryEntry(
  entry: DirectoryEntry,
  parentPath: string,
  add: (path: string, content: string, replace?: boolean) => void,
  topicName: string,
) {
  const relativePath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
  normalizeZipEntry(relativePath);
  if (entry.type === "file") {
    if (
      [
        "README.md",
        "AGENTS.md",
        "PLAN.md",
        "PROGRESS.md",
        "package.json",
        "project.json",
        "docs/idea.md",
        "docs/product-catalog.md",
      ].includes(relativePath)
    ) {
      return;
    }
    add(
      relativePath,
      relativePath === "src/index.js"
        ? `// TODO: Build ${topicName.replace(/[\r\n*]/g, " ").trim()}.\n`
        : "",
    );
    return;
  }
  if (entry.children.length === 0) {
    add(`${relativePath}/`, "");
    return;
  }
  for (const child of entry.children) {
    addDirectoryEntry(child, relativePath, add, topicName);
  }
}

function normalizeZipEntry(value: string) {
  if (
    !value ||
    value.startsWith("/") ||
    value.startsWith("\\") ||
    /^[a-z]:/i.test(value) ||
    value.includes("\\") ||
    value.includes("\0")
  ) {
    return null;
  }
  const segments = value.split("/").filter((segment) => segment.length > 0);
  if (segments.some((segment) => segment === "." || segment === "..")) {
    return null;
  }
  return value;
}

function toPackageName(topicName: string) {
  return (
    topicName
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "thoughtzip-project"
  );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
