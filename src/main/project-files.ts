import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { dialog, type BrowserWindow } from "electron";
import {
  IMPORT_CONVERSATIONS_CHANNEL,
  OPEN_PROJECT_CHANNEL,
  SAVE_PROJECT_CHANNEL,
  openProjectInputSchema,
  type OpenProjectResult,
} from "../core/project-files.js";
import { projectSchema } from "../core/project.js";

export function registerProjectFiles(
  window: BrowserWindow,
  rendererUrl: string,
) {
  const { webContents } = window;
  function handle(channel: string, handler: (input: unknown) => unknown) {
    webContents.ipc.handle(channel, (event, input: unknown) => {
      if (
        event.senderFrame !== webContents.mainFrame ||
        event.senderFrame.url !== rendererUrl
      ) {
        throw new Error("Unrecognized project file request.");
      }

      return handler(input);
    });
  }

  handle(SAVE_PROJECT_CHANNEL, (input) => saveProject(window, input));
  handle(OPEN_PROJECT_CHANNEL, (input) =>
    openProject(window, openProjectInputSchema.parse(input)),
  );
  handle(IMPORT_CONVERSATIONS_CHANNEL, (input) => {
    if (input !== undefined) {
      throw new Error("Conversation import takes no input.");
    }
    return importConversations(window);
  });
}

const jsonFilters = [{ name: "JSON files", extensions: ["json"] }];

async function saveProject(window: BrowserWindow, input: unknown) {
  const project = projectSchema.safeParse(input);
  if (!project.success) {
    throw new Error("Invalid project data.");
  }
  const { canceled, filePath } = await dialog.showSaveDialog(window, {
    title: "Save project",
    defaultPath: "project.json",
    filters: jsonFilters,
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
}

async function openProject(
  window: BrowserWindow,
  hasUnsavedChanges: boolean,
): Promise<OpenProjectResult> {
  const { canceled, filePaths } = await dialog.showOpenDialog(window, {
    title: "Open project",
    filters: jsonFilters,
    properties: ["openFile"],
  });
  const [filePath] = filePaths;
  if (canceled || !filePath) {
    return null;
  }

  let content: Buffer;
  try {
    content = await readFile(filePath);
  } catch {
    return { error: "read" };
  }
  let input: unknown;
  try {
    input = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(content),
    );
  } catch {
    return { error: "invalid" };
  }
  const project = projectSchema.safeParse(input);
  if (!project.success) {
    return { error: "invalid" };
  }

  if (hasUnsavedChanges) {
    const { response } = await dialog.showMessageBox(window, {
      type: "question",
      message: "Open this project and discard unsaved changes?",
      buttons: ["Keep editing", "Discard and open"],
      defaultId: 0,
      cancelId: 0,
    });
    if (response !== 1) {
      return null;
    }
  }

  return { filename: basename(filePath), project: project.data };
}

async function importConversations(window: BrowserWindow) {
  const { canceled, filePaths } = await dialog.showOpenDialog(window, {
    title: "Import assistant conversations",
    filters: [{ name: "Text files", extensions: ["txt", "md"] }],
    properties: ["openFile", "multiSelections"],
  });
  if (canceled) {
    return [];
  }
  const decoder = new TextDecoder("utf-8", { fatal: true });
  return Promise.all(
    filePaths.map(async (filePath) => {
      const text = decoder.decode(await readFile(filePath));
      if (!text.trim() || text.includes("\0")) {
        throw new Error("Choose a nonempty text file.");
      }
      return text;
    }),
  );
}
