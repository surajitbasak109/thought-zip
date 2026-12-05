import { contextBridge, ipcRenderer } from "electron";
import type {
  HAS_API_TOKEN_CHANNEL,
  SAVE_API_TOKEN_CHANNEL,
} from "../core/token-settings.js";
import type {
  EXPORT_CONVERSATIONS_CHANNEL,
  GENERATE_PROJECT_ZIP_CHANNEL,
  IMPORT_CONVERSATIONS_CHANNEL,
  OPEN_PROJECT_CHANNEL,
  PICK_ONBOARDING_FILE_CHANNEL,
  SAVE_PROJECT_CHANNEL,
  ThoughtzipApi,
} from "../core/project-files.js";

// Sandboxed preloads cannot load local modules at runtime.
const hasApiTokenChannel: typeof HAS_API_TOKEN_CHANNEL =
  "settings:has-api-token";
const saveApiTokenChannel: typeof SAVE_API_TOKEN_CHANNEL =
  "settings:save-api-token";
const saveProjectChannel: typeof SAVE_PROJECT_CHANNEL = "project:save";
const openProjectChannel: typeof OPEN_PROJECT_CHANNEL = "project:open";
const pickOnboardingFileChannel: typeof PICK_ONBOARDING_FILE_CHANNEL =
  "project:pick-onboarding-file";
const importConversationsChannel: typeof IMPORT_CONVERSATIONS_CHANNEL =
  "project:import-conversations";
const generateProjectZipChannel: typeof GENERATE_PROJECT_ZIP_CHANNEL =
  "project:generate-zip";
const exportConversationsChannel: typeof EXPORT_CONVERSATIONS_CHANNEL =
  "project:export-conversations";
const api: ThoughtzipApi = {
  hasApiToken: () => ipcRenderer.invoke(hasApiTokenChannel),
  saveApiToken: (token) => ipcRenderer.invoke(saveApiTokenChannel, token),
  saveProject: (project) => ipcRenderer.invoke(saveProjectChannel, project),
  openProject: (hasUnsavedChanges) =>
    ipcRenderer.invoke(openProjectChannel, hasUnsavedChanges),
  importConversations: () => ipcRenderer.invoke(importConversationsChannel),
  pickOnboardingFile: (kind) =>
    ipcRenderer.invoke(pickOnboardingFileChannel, kind),
  generateProjectZip: (project) =>
    ipcRenderer.invoke(generateProjectZipChannel, project),
  exportConversations: (conversations, format) =>
    ipcRenderer.invoke(exportConversationsChannel, { conversations, format }),
};

contextBridge.exposeInMainWorld("thoughtzip", api);
