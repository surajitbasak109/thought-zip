import type { BrowserWindowConstructorOptions } from "electron";

export const windowOptions = {
  width: 960,
  height: 640,
  show: false,
  webPreferences: {
    sandbox: true,
    contextIsolation: true,
    nodeIntegration: false,
  },
} satisfies BrowserWindowConstructorOptions;
