import { fileURLToPath } from "node:url";
import { app, BrowserWindow } from "electron";
import { registerLocalDrafts } from "./local-drafts.js";
import { registerProjectFiles } from "./project-files.js";
import { registerTokenSettings } from "./token-settings.js";
import { windowOptions } from "./window-options.js";

app.on("window-all-closed", () => app.quit());

async function openWindow() {
  const window = new BrowserWindow({
    ...windowOptions,
    webPreferences: {
      ...windowOptions.webPreferences,
      preload: fileURLToPath(new URL("../preload/index.cjs", import.meta.url)),
    },
  });

  window.once("ready-to-show", () => window.show());
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  const devRendererUrl = app.isPackaged
    ? undefined
    : process.env.THOUGHTZIP_DEV_RENDERER_URL;
  const rendererUrl = new URL(
    devRendererUrl ?? "../../renderer/index.html",
    import.meta.url,
  ).href;
  registerProjectFiles(window, rendererUrl);
  registerTokenSettings(window, rendererUrl);
  registerLocalDrafts(window, rendererUrl);
  await window.loadURL(rendererUrl);
}

app
  .whenReady()
  .then(openWindow)
  .catch((error: unknown) => {
    console.error("Could not open the Thoughtzip window.", error);
    app.exit(1);
  });
