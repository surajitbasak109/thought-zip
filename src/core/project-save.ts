import type { Project } from "./project.js";

export const SAVE_PROJECT_CHANNEL = "project:save";

export interface ThoughtzipApi {
  saveProject(project: Project): Promise<string | null>;
}
