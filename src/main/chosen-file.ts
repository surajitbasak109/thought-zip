import { lstat, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { dialog, type BrowserWindow } from "electron";

export async function writeChosenFile(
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

export function ensureExtension(filePath: string, extension: string) {
  return filePath.toLowerCase().endsWith(extension)
    ? filePath
    : `${filePath}${extension}`;
}
