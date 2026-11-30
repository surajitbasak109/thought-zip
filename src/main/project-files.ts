import {
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { ZipFile } from "yazl";
import { BrowserWindow, dialog } from "electron";
import {
  EXPORT_CONVERSATIONS_CHANNEL,
  GENERATE_PROJECT_ZIP_CHANNEL,
  IMPORT_CONVERSATIONS_CHANNEL,
  OPEN_PROJECT_CHANNEL,
  PICK_ONBOARDING_FILE_CHANNEL,
  SAVE_PROJECT_CHANNEL,
  exportConversationsInputSchema,
  openProjectInputSchema,
  onboardingFileKindSchema,
  type OpenProjectResult,
} from "../core/project-files.js";
import { collectProjectFiles, projectSchema } from "../core/project.js";
import {
  cleanConversations,
  createConversationHtml,
  exportConversations as formatConversations,
  generateProjectFiles,
  getProjectDirectoryName,
} from "../core/project-generator.js";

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
  handle(PICK_ONBOARDING_FILE_CHANNEL, (input) =>
    pickOnboardingFile(window, onboardingFileKindSchema.parse(input)),
  );
  handle(GENERATE_PROJECT_ZIP_CHANNEL, (input) =>
    generateProjectZip(window, input),
  );
  handle(EXPORT_CONVERSATIONS_CHANNEL, (input) =>
    exportConversationFile(window, exportConversationsInputSchema.parse(input)),
  );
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
  });
  if (canceled || !filePath) {
    return null;
  }

  const { project: savedProject, files } = collectProjectFiles(project.data);
  const parentDirectory = dirname(filePath);
  await mkdir(parentDirectory, { recursive: true });
  const filesDirectory = join(parentDirectory, `${basename(filePath)}.files`);
  const onboardingDirectory = join(filesDirectory, "onboarding");
  const temporaryDirectory = await mkdtemp(
    join(parentDirectory, ".thoughtzip-save-"),
  );
  try {
    await mkdir(temporaryDirectory, { recursive: true });
    for (const file of files) {
      const targetPath = join(temporaryDirectory, file.relativePath);
      await mkdir(dirname(targetPath), { recursive: true });
      await writeFile(targetPath, file.content, {
        encoding: "utf8",
        mode: 0o600,
      });
    }
    const temporaryFile = join(temporaryDirectory, basename(filePath));
    await writeFile(
      temporaryFile,
      JSON.stringify(savedProject, null, 2) + "\n",
      { encoding: "utf8", mode: 0o600 },
    );

    const existingProject = await lstat(filePath).catch((error: unknown) => {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    });
    if (existingProject && !existingProject.isFile()) {
      throw new Error("The chosen save path is not a regular file.");
    }
    const existingFilesDirectory = await lstat(filesDirectory).catch(
      (error: unknown) => {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      },
    );
    if (
      existingFilesDirectory &&
      (!existingFilesDirectory.isDirectory() ||
        existingFilesDirectory.isSymbolicLink())
    ) {
      throw new Error("The project files path is not a folder.");
    }
    const existingAttachments = await lstat(onboardingDirectory).catch(
      (error: unknown) => {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      },
    );
    if (
      existingAttachments &&
      (!existingAttachments.isDirectory() ||
        existingAttachments.isSymbolicLink())
    ) {
      throw new Error("The onboarding path is not a folder.");
    }
    if (existingProject || (files.length > 0 && existingFilesDirectory)) {
      const { response } = await dialog.showMessageBox(window, {
        type: "question",
        message: "Replace the existing project and onboarding files?",
        buttons: ["Keep existing files", "Replace files"],
        defaultId: 0,
        cancelId: 0,
      });
      if (response !== 1) return null;
    }

    for (const file of files) {
      const stagedPath = join(temporaryDirectory, file.relativePath);
      const targetPath = join(filesDirectory, file.relativePath);
      const targetDirectory = dirname(targetPath);
      const existingDirectory = await lstat(targetDirectory).catch(
        (error: unknown) => {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
          throw error;
        },
      );
      if (
        existingDirectory &&
        (!existingDirectory.isDirectory() || existingDirectory.isSymbolicLink())
      ) {
        throw new Error("The onboarding folder contains an invalid path.");
      }
      await mkdir(targetDirectory, { recursive: true });
      await rename(stagedPath, targetPath);
    }
    await rename(temporaryFile, filePath);
  } finally {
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

  const filesDirectory = join(dirname(filePath), `${basename(filePath)}.files`);
  const onboardingDirectory = join(filesDirectory, "onboarding");
  const attachmentPaths = {
    existingPlan: project.data.onboarding?.existingPlan,
    progressDocument: project.data.onboarding?.progressDocument,
    agentsInstructions: project.data.onboarding?.agentsInstructions,
  };
  const restoredOnboarding = { ...project.data.onboarding };
  for (const [kind, attachment] of Object.entries(attachmentPaths)) {
    if (!attachment?.selected) continue;
    const filename = attachment.filename;
    if (!filename) continue;
    const safeFilename = basename(filename);
    try {
      const content = await readFile(
        join(onboardingDirectory, kind, safeFilename),
      );
      restoredOnboarding[kind as keyof typeof attachmentPaths] = {
        selected: true,
        filename: safeFilename,
        content: new TextDecoder("utf-8", { fatal: true }).decode(content),
      };
    } catch {
      restoredOnboarding[kind as keyof typeof attachmentPaths] = {
        selected: false,
      };
    }
  }

  return {
    filename: basename(filePath),
    project: { ...project.data, onboarding: restoredOnboarding },
  };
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

const onboardingTitles = {
  existingPlan: "Choose an existing project plan",
  progressDocument: "Choose a progress document",
  agentsInstructions: "Choose an AGENTS.md file",
} as const;

async function pickOnboardingFile(
  window: BrowserWindow,
  kind: keyof typeof onboardingTitles,
) {
  const { canceled, filePaths } = await dialog.showOpenDialog(window, {
    title: onboardingTitles[kind],
    filters: [{ name: "Text and Markdown files", extensions: ["md", "txt"] }],
    properties: ["openFile"],
  });
  const [filePath] = filePaths;
  if (canceled || !filePath) {
    return null;
  }

  const content = new TextDecoder("utf-8", { fatal: true }).decode(
    await readFile(filePath),
  );
  if (!content.trim() || content.includes("\0")) {
    throw new Error("Choose a nonempty UTF-8 text file.");
  }
  return { filename: basename(filePath), content };
}

async function generateProjectZip(window: BrowserWindow, input: unknown) {
  const project = projectSchema.safeParse(input);
  if (!project.success) {
    throw new Error("Invalid project data.");
  }
  const { response: layoutResponse } = await dialog.showMessageBox(window, {
    type: "question",
    message: "Choose the ZIP folder layout",
    detail:
      "Choose whether the ZIP should create a project folder or place its files directly in the selected directory.",
    buttons: [
      "Create a project folder",
      "Extract into the selected directory",
      "Cancel",
    ],
    defaultId: 0,
    cancelId: 2,
  });
  if (layoutResponse === 2) return null;
  const layout = layoutResponse === 1 ? "current-directory" : "project-folder";
  const { canceled, filePath } = await dialog.showSaveDialog(window, {
    title: "Save project ZIP",
    defaultPath: `${getProjectDirectoryName(project.data)}.zip`,
    filters: [{ name: "ZIP archive", extensions: ["zip"] }],
  });
  if (canceled || !filePath) return null;

  const destination = ensureExtension(filePath, ".zip");
  const files = generateProjectFiles(project.data, layout);
  const conversations = cleanConversations(
    project.data.assistantConversations ?? [],
  );
  const prefix =
    layout === "project-folder"
      ? `${getProjectDirectoryName(project.data)}/`
      : "";
  const pdf =
    conversations.length > 0
      ? {
          relativePath: `${prefix}conversations/conversations.pdf`,
          content: await renderPdf(createConversationHtml(conversations)),
        }
      : undefined;
  const zip = await createZipBuffer(files, pdf);
  if (!(await writeChosenFile(window, destination, zip))) return null;
  return basename(destination);
}

async function exportConversationFile(
  window: BrowserWindow,
  input: ReturnType<typeof exportConversationsInputSchema.parse>,
) {
  const conversations = cleanConversations(input.conversations);
  const extension = input.format;
  const { canceled, filePath } = await dialog.showSaveDialog(window, {
    title: `Export conversations as ${extension.toUpperCase()}`,
    defaultPath: `conversations.${extension}`,
    filters: [
      { name: `${extension.toUpperCase()} files`, extensions: [extension] },
    ],
  });
  if (canceled || !filePath) return null;

  const destination = ensureExtension(filePath, `.${extension}`);
  const content =
    input.format === "pdf"
      ? await renderPdf(createConversationHtml(conversations))
      : Buffer.from(formatConversations(conversations, input.format), "utf8");
  if (!(await writeChosenFile(window, destination, content))) return null;
  return basename(destination);
}

function createZipBuffer(
  files: Array<{ relativePath: string; content: string }>,
  pdf?: { relativePath: string; content: Buffer },
) {
  const archive = new ZipFile();
  const chunks: Buffer[] = [];
  const result = new Promise<Buffer>((resolve, reject) => {
    archive.outputStream.on("data", (chunk: Buffer) => chunks.push(chunk));
    archive.outputStream.on("error", reject);
    archive.outputStream.on("end", () => resolve(Buffer.concat(chunks)));
  });

  for (const file of files) {
    const entry = normalizeZipEntry(file.relativePath);
    if (!entry) throw new Error("The project contains an unsafe ZIP path.");
    if (entry.endsWith("/")) {
      archive.addEmptyDirectory(entry);
    } else {
      archive.addBuffer(Buffer.from(file.content, "utf8"), entry);
    }
  }
  if (pdf) {
    const entry = normalizeZipEntry(pdf.relativePath);
    if (!entry) throw new Error("The project contains an unsafe ZIP path.");
    archive.addBuffer(pdf.content, entry);
  }
  archive.end();
  return result;
}

function normalizeZipEntry(value: string) {
  if (
    !value ||
    value.startsWith("/") ||
    value.startsWith("\\") ||
    /^[a-z]:/i.test(value) ||
    value.includes("\\") ||
    value.includes("\0") ||
    value.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    return null;
  }
  return value;
}

async function renderPdf(html: string) {
  const pdfWindow = new BrowserWindow({
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  try {
    await pdfWindow.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(html)}`,
    );
    return Buffer.from(
      await pdfWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: "A4",
      }),
    );
  } finally {
    pdfWindow.destroy();
  }
}

async function writeChosenFile(
  window: BrowserWindow,
  filePath: string,
  contents: Buffer,
) {
  const existing = await lstat(filePath).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  });
  if (existing && (!existing.isFile() || existing.isSymbolicLink())) {
    throw new Error("The chosen path is not a regular file.");
  }
  if (existing) {
    const { response } = await dialog.showMessageBox(window, {
      type: "question",
      message: `Replace ${basename(filePath)}?`,
      buttons: ["Keep existing file", "Replace file"],
      defaultId: 0,
      cancelId: 0,
    });
    if (response !== 1) return false;
  }
  const temporaryDirectory = await mkdtemp(
    join(dirname(filePath), ".thoughtzip-export-"),
  );
  try {
    const temporaryFile = join(temporaryDirectory, basename(filePath));
    await writeFile(temporaryFile, contents, { mode: 0o600 });
    await rename(temporaryFile, filePath);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true }).catch(
      () => undefined,
    );
  }
  return true;
}

function ensureExtension(filePath: string, extension: string) {
  return filePath.toLowerCase().endsWith(extension)
    ? filePath
    : `${filePath}${extension}`;
}
