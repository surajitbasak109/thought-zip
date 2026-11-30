import { mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { dialog, type BrowserWindow } from "electron";
import { SAVE_PROJECT_CHANNEL } from "../core/project-save.js";
import { projectSchema } from "../core/project.js";

export function registerProjectSave(
  window: BrowserWindow,
  rendererUrl: string,
) {
  const { webContents } = window;
  webContents.ipc.handle(
    SAVE_PROJECT_CHANNEL,
    async (event, input: unknown) => {
      if (
        event.senderFrame !== webContents.mainFrame ||
        event.senderFrame.url !== rendererUrl
      ) {
        throw new Error("Unrecognized project save request.");
      }

      const project = projectSchema.safeParse(input);
      if (!project.success) {
        throw new Error("Invalid project data.");
      }
      const { canceled, filePath } = await dialog.showSaveDialog(window, {
        title: "Save project",
        defaultPath: "project.json",
        filters: [{ name: "JSON files", extensions: ["json"] }],
        properties: ["showOverwriteConfirmation"],
      });
      if (canceled || !filePath) {
        return null;
      }

      const temporaryDirectory = await mkdtemp(
        join(dirname(filePath), ".thoughtzip-"),
      );
      try {
        const temporaryFile = join(temporaryDirectory, "project.json");
        await writeFile(
          temporaryFile,
          JSON.stringify(project.data, null, 2) + "\n",
          { encoding: "utf8", mode: 0o600 },
        );
        await rename(temporaryFile, filePath);
      } finally {
        // Cleanup failures should not obscure the outcome of the save itself.
        await rm(temporaryDirectory, { recursive: true, force: true }).catch(
          () => undefined,
        );
      }
      return basename(filePath);
    },
  );
}
