import { z } from "zod";
import { projectSchema, type Project } from "./project.js";

export const SAVE_PROJECT_CHANNEL = "project:save";
export const OPEN_PROJECT_CHANNEL = "project:open";
export const IMPORT_CONVERSATIONS_CHANNEL = "project:import-conversations";
export const openProjectInputSchema = z.boolean();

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
}
