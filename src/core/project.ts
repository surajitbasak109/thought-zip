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

export const projectSchema = z.strictObject({
  schemaVersion: z.literal(PROJECT_SCHEMA_VERSION),
  topicName: nonblankText,
  idea: idea.optional(),
  technology: z.strictObject({ stack: technologyStack }).optional(),
  productCatalog: z.array(product).optional(),
  assistantConversations: z.array(z.string()).optional(),
});

export type Project = z.infer<typeof projectSchema>;
