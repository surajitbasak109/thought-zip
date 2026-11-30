import { z } from "zod";
import { projectSchema, type Project } from "./project.js";

export const SAVE_PROJECT_CHANNEL = "project:save";
export const OPEN_PROJECT_CHANNEL = "project:open";
export const IMPORT_CONVERSATIONS_CHANNEL = "project:import-conversations";
export const PICK_ONBOARDING_FILE_CHANNEL = "project:pick-onboarding-file";
export const openProjectInputSchema = z.boolean();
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

export interface ThoughtzipApi {
  saveProject(project: Project): Promise<string | null>;
  openProject(
    hasUnsavedChanges: z.infer<typeof openProjectInputSchema>,
  ): Promise<OpenProjectResult>;
  importConversations(): Promise<string[]>;
  pickOnboardingFile(
    kind: z.infer<typeof onboardingFileKindSchema>,
  ): Promise<z.infer<typeof pickOnboardingFileResultSchema>>;
}
