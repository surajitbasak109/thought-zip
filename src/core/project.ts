import { z } from "zod";

export const PROJECT_SCHEMA_VERSION = 1;

const nonblankText = z
  .string()
  .refine((text) => text.trim().length > 0, "Enter a value.");

const entryName = nonblankText.refine(
  (name) =>
    name !== "." &&
    !name.includes("..") &&
    !/[\\/]/.test(name) &&
    !/^[a-z]:/i.test(name) &&
    !name.includes("\0"),
  "Use a single file or folder name without path separators or parent segments.",
);

const fileEntry = z.strictObject({
  type: z.literal("file"),
  name: entryName,
});

const folderEntry = z.strictObject({
  type: z.literal("directory"),
  name: entryName,
  get children(): z.ZodArray<typeof directoryEntry> {
    return z.array(directoryEntry);
  },
});

const directoryEntry = z.discriminatedUnion("type", [fileEntry, folderEntry]);

const packageEntry = z.strictObject({
  name: nonblankText,
  libs: z.array(z.string()),
  plugins: z.array(z.string()),
});

export const supportedOsSchema = z.enum(["windows11", "linux", "mac"]);

const technologyStack = z
  .strictObject({
    language: z.string(),
    runtime: z.string(),
    secondaryRuntime: z.string(),
    packageManager: z.string(),
    framework: z.string().nullable(),
    packages: z.array(packageEntry),
    tools: z.array(z.string()),
    platforms: z.array(z.string()),
    supportedOs: z.array(supportedOsSchema),
    directoryStructure: z.array(directoryEntry),
  })
  .partial();

const approach = z
  .strictObject({
    problem: z.string(),
    hardSolution: z.string(),
    mediumSolution: z.string(),
    hybridSolution: z.string(),
    implementationStrategy: z.string(),
  })
  .partial();

const idea = z.strictObject({
  why: z.string().optional(),
  when: z.string().optional(),
  how: approach.optional(),
});

const product = z.strictObject({
  name: nonblankText,
  description: z.string().optional(),
  features: z.array(z.string()).optional(),
  status: z.string().optional(),
});

export const onboardingFileKinds = [
  "existingPlan",
  "progressDocument",
  "agentsInstructions",
] as const;

export const onboardingAttachmentSchema = z.strictObject({
  selected: z.boolean(),
  filename: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
});

const onboardingSchema = z.strictObject({
  existingPlan: onboardingAttachmentSchema.optional(),
  progressDocument: onboardingAttachmentSchema.optional(),
  agentsInstructions: onboardingAttachmentSchema.optional(),
});

export const projectSchema = z.strictObject({
  schemaVersion: z.literal(PROJECT_SCHEMA_VERSION),
  topicName: nonblankText,
  idea: idea.optional(),
  technology: z.strictObject({ stack: technologyStack }).optional(),
  productCatalog: z.array(product).optional(),
  assistantConversations: z.array(z.string()).optional(),
  onboarding: onboardingSchema.optional(),
});

export type Project = z.infer<typeof projectSchema>;

export function createDefaultProject(topicName = "Untitled project"): Project {
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    topicName,
    technology: {
      stack: {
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
      },
    },
  };
}

export function createProjectPreview(project: Project): Project {
  const defaults = createDefaultProject(
    project.topicName.trim() ? project.topicName : "Untitled project",
  );
  const preview = {
    ...defaults,
    ...project,
    topicName: project.topicName.trim()
      ? project.topicName
      : "Untitled project",
    technology: {
      stack: {
        ...defaults.technology!.stack,
        ...project.technology?.stack,
      },
    },
  };
  return collectProjectFiles(preview).project;
}

export function collectProjectFiles(project: Project) {
  const onboarding = project.onboarding;
  const files = [
    onboarding?.existingPlan?.selected &&
    onboarding.existingPlan.filename &&
    onboarding.existingPlan.content
      ? {
          relativePath: `onboarding/existingPlan/${safeAttachmentName(onboarding.existingPlan.filename)}`,
          content: onboarding.existingPlan.content,
        }
      : undefined,
    onboarding?.progressDocument?.selected &&
    onboarding.progressDocument.filename &&
    onboarding.progressDocument.content
      ? {
          relativePath: `onboarding/progressDocument/${safeAttachmentName(onboarding.progressDocument.filename)}`,
          content: onboarding.progressDocument.content,
        }
      : undefined,
    onboarding?.agentsInstructions?.selected &&
    onboarding.agentsInstructions.filename &&
    onboarding.agentsInstructions.content
      ? {
          relativePath: `onboarding/agentsInstructions/${safeAttachmentName(onboarding.agentsInstructions.filename)}`,
          content: onboarding.agentsInstructions.content,
        }
      : undefined,
  ].filter((file) => file !== undefined);

  const savedOnboarding = onboarding
    ? Object.fromEntries(
        Object.entries(onboarding).map(([kind, attachment]) => [
          kind,
          attachment?.selected
            ? { selected: true, filename: attachment.filename }
            : attachment,
        ]),
      )
    : undefined;
  return {
    project: { ...project, onboarding: savedOnboarding },
    files,
  };
}

function safeAttachmentName(filename: string) {
  const normalized = filename.normalize("NFKC").replace(/[\\/]/g, "_");
  return normalized === "." || normalized === ".." || !normalized.trim()
    ? "attachment.txt"
    : normalized;
}
