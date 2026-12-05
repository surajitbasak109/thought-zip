import { contextBridge, ipcRenderer } from "electron";
import type {
  GENERATE_LOCAL_DRAFT_CHANNEL,
  LIST_DRAFT_MODELS_CHANNEL,
  SAVE_LOCAL_DRAFT_CHANNEL,
} from "../core/local-drafts.js";
import type {
  HAS_API_TOKEN_CHANNEL,
  SAVE_API_TOKEN_CHANNEL,
} from "../core/token-settings.js";
import type {
  EXPORT_CONVERSATIONS_CHANNEL,
  GENERATE_PROJECT_ZIP_CHANNEL,
  IMPORT_CONVERSATIONS_CHANNEL,
  OPEN_IN_VS_CODE_CHANNEL,
  OPEN_PROJECT_CHANNEL,
  PICK_ONBOARDING_FILE_CHANNEL,
  SAVE_PROJECT_CHANNEL,
  ThoughtzipApi,
} from "../core/project-files.js";

// Sandboxed preloads cannot load local modules at runtime.
const listDraftModelsChannel: typeof LIST_DRAFT_MODELS_CHANNEL =
  "draft:list-models";
const generateLocalDraftChannel: typeof GENERATE_LOCAL_DRAFT_CHANNEL =
  "draft:generate";
const saveLocalDraftChannel: typeof SAVE_LOCAL_DRAFT_CHANNEL = "draft:save";
const hasApiTokenChannel: typeof HAS_API_TOKEN_CHANNEL =
  "settings:has-api-token";
const saveApiTokenChannel: typeof SAVE_API_TOKEN_CHANNEL =
  "settings:save-api-token";
const saveProjectChannel: typeof SAVE_PROJECT_CHANNEL = "project:save";
const openInVsCodeChannel: typeof OPEN_IN_VS_CODE_CHANNEL =
  "project:open-in-vs-code";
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
  openInVsCode: () => ipcRenderer.invoke(openInVsCodeChannel),
  listDraftModels: () => ipcRenderer.invoke(listDraftModelsChannel),
  generateLocalDraft: (input) =>
    ipcRenderer.invoke(generateLocalDraftChannel, input),
  saveLocalDraft: (id) => ipcRenderer.invoke(saveLocalDraftChannel, id),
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
