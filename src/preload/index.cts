import { contextBridge, ipcRenderer } from "electron";
import type {
  IMPORT_CONVERSATIONS_CHANNEL,
  OPEN_PROJECT_CHANNEL,
  PICK_ONBOARDING_FILE_CHANNEL,
  SAVE_PROJECT_CHANNEL,
  ThoughtzipApi,
} from "../core/project-files.js";

// Sandboxed preloads cannot load local modules at runtime.
const saveProjectChannel: typeof SAVE_PROJECT_CHANNEL = "project:save";
const openProjectChannel: typeof OPEN_PROJECT_CHANNEL = "project:open";
const pickOnboardingFileChannel: typeof PICK_ONBOARDING_FILE_CHANNEL =
  "project:pick-onboarding-file";
const importConversationsChannel: typeof IMPORT_CONVERSATIONS_CHANNEL =
  "project:import-conversations";
const api: ThoughtzipApi = {
  saveProject: (project) => ipcRenderer.invoke(saveProjectChannel, project),
  openProject: (hasUnsavedChanges) =>
    ipcRenderer.invoke(openProjectChannel, hasUnsavedChanges),
  importConversations: () => ipcRenderer.invoke(importConversationsChannel),
  pickOnboardingFile: (kind) =>
    ipcRenderer.invoke(pickOnboardingFileChannel, kind),
};

contextBridge.exposeInMainWorld("thoughtzip", api);
