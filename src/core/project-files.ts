import { z } from "zod";
import type {
  GenerateLocalDraftInput,
  LocalDraftPreview,
} from "./local-drafts.js";
import { projectSchema, type Project } from "./project.js";
import type { SaveApiTokenResult } from "./token-settings.js";

export const SAVE_PROJECT_CHANNEL = "project:save";
export const OPEN_PROJECT_CHANNEL = "project:open";
export const IMPORT_CONVERSATIONS_CHANNEL = "project:import-conversations";
export const PICK_ONBOARDING_FILE_CHANNEL = "project:pick-onboarding-file";
export const GENERATE_PROJECT_ZIP_CHANNEL = "project:generate-zip";
export const EXPORT_CONVERSATIONS_CHANNEL = "project:export-conversations";
export const OPEN_IN_VS_CODE_CHANNEL = "project:open-in-vs-code";
export const openProjectInputSchema = z.boolean();
export const zipLayoutSchema = z.enum(["project-folder", "current-directory"]);
export const conversationExportFormatSchema = z.enum([
  "json",
  "xml",
  "html",
  "pdf",
]);
export const exportConversationsInputSchema = z.strictObject({
  conversations: z.array(z.string()),
  format: conversationExportFormatSchema,
});
export const fileActionResultSchema = z.union([z.string().min(1), z.null()]);
export const openInVsCodeResultSchema = z
  .enum(["opened", "missing", "invalid-folder", "failed"])
  .nullable();
export const onboardingFileKindSchema = z.enum([
  "existingPlan",
  "progressDocument",
  "agentsInstructions",
]);
export const pickOnboardingFileResultSchema = z.union([
  z.strictObject({ filename: z.string().min(1), content: z.string().min(1) }),
  z.null(),
]);

export const openProjectResultSchema = z.union([
  z.strictObject({ filename: z.string(), project: projectSchema }),
  z.strictObject({ error: z.enum(["read", "invalid"]) }),
  z.null(),
]);

export type OpenProjectResult = z.infer<typeof openProjectResultSchema>;
export type ZipLayout = z.infer<typeof zipLayoutSchema>;
export type ConversationExportFormat = z.infer<
  typeof conversationExportFormatSchema
>;

export interface ThoughtzipApi {
  openInVsCode(): Promise<z.infer<typeof openInVsCodeResultSchema>>;
  listDraftModels(): Promise<string[]>;
  generateLocalDraft(
    input: GenerateLocalDraftInput,
  ): Promise<LocalDraftPreview>;
  saveLocalDraft(id: string): Promise<string | null>;
  hasApiToken(): Promise<boolean>;
  saveApiToken(token: string): Promise<SaveApiTokenResult>;
  saveProject(project: Project): Promise<string | null>;
  openProject(
    hasUnsavedChanges: z.infer<typeof openProjectInputSchema>,
  ): Promise<OpenProjectResult>;
  importConversations(): Promise<string[]>;
  pickOnboardingFile(
    kind: z.infer<typeof onboardingFileKindSchema>,
  ): Promise<z.infer<typeof pickOnboardingFileResultSchema>>;
  generateProjectZip(project: Project): Promise<string | null>;
  exportConversations(
    conversations: string[],
    format: ConversationExportFormat,
  ): Promise<string | null>;
}
