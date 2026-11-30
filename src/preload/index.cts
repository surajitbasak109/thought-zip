import { contextBridge, ipcRenderer } from "electron";
import type {
  SAVE_PROJECT_CHANNEL,
  ThoughtzipApi,
} from "../core/project-save.js";

// Sandboxed preloads cannot load local modules at runtime.
const saveProjectChannel: typeof SAVE_PROJECT_CHANNEL = "project:save";
const api: ThoughtzipApi = {
  saveProject: (project) => ipcRenderer.invoke(saveProjectChannel, project),
};

contextBridge.exposeInMainWorld("thoughtzip", api);
