import { execFile } from "node:child_process";
import { stat } from "node:fs/promises";
import { isAbsolute } from "node:path";
import { promisify } from "node:util";
import { dialog, type BrowserWindow } from "electron";
import type { ThoughtzipApi } from "../core/project-files.js";

const run = promisify(execFile);

export async function openInVsCode(
  window: BrowserWindow,
): ReturnType<ThoughtzipApi["openInVsCode"]> {
  const { canceled, filePaths } = await dialog.showOpenDialog(window, {
    title: "Choose an extracted project folder",
    buttonLabel: "Open in VS Code",
    properties: ["openDirectory"],
  });
  const [folder] = filePaths;
  if (canceled || !folder) return null;
  if (
    !isAbsolute(folder) ||
    !(await stat(folder).catch(() => null))?.isDirectory()
  ) {
    return "invalid-folder";
  }

  try {
    await run("code", ["--", folder], { timeout: 15000 });
    return "opened";
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT"
      ? "missing"
      : "failed";
  }
}
