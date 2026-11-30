import { fileURLToPath } from "node:url";
import { app, BrowserWindow } from "electron";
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
  if (devRendererUrl) {
    await window.loadURL(devRendererUrl);
  } else {
    await window.loadFile(
      fileURLToPath(new URL("../../renderer/index.html", import.meta.url)),
    );
  }
}

app
  .whenReady()
  .then(openWindow)
  .catch((error: unknown) => {
    console.error("Could not open the Thoughtzip window.", error);
    app.exit(1);
  });
