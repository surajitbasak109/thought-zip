import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { app, safeStorage, type BrowserWindow } from "electron";
import {
  HAS_API_TOKEN_CHANNEL,
  SAVE_API_TOKEN_CHANNEL,
  apiTokenSchema,
  type SaveApiTokenResult,
} from "../core/token-settings.js";

let sessionToken: string | undefined;

function hasInsecureLinuxBackend() {
  return (
    process.platform === "linux" &&
    ["basic_text", "unknown"].includes(safeStorage.getSelectedStorageBackend())
  );
}

function usesLinuxFallback(ciphertext: Buffer) {
  // Electron's async encryptor can use Chromium's fixed-key fallback
  // when the selected Linux secret store is unavailable.
  return (
    process.platform === "linux" &&
    ciphertext.subarray(0, 3).toString("ascii") === "v10"
  );
}

export function registerTokenSettings(
  window: BrowserWindow,
  rendererUrl: string,
) {
  const { webContents } = window;
  const userData = app.getPath("userData");
  const tokenPath = join(userData, "ai-token.enc");
  let pending = Promise.resolve();

  function handle(
    channel: string,
    handler: (args: unknown[]) => Promise<unknown>,
  ) {
    webContents.ipc.handle(channel, (event, ...args: unknown[]) => {
      if (
        !event.senderFrame ||
        event.senderFrame !== webContents.mainFrame ||
        event.senderFrame.url.split("#", 1)[0] !== rendererUrl
      ) {
        throw new Error("Unrecognized token settings request.");
      }

      const operation = pending.then(() => handler(args));
      pending = operation.then(
        () => {},
        () => {},
      );
      return operation;
    });
  }

  handle(HAS_API_TOKEN_CHANNEL, async (args) => {
    if (args.length !== 0) {
      throw new Error("Checking token presence takes no input.");
    }
    if (sessionToken !== undefined) return true;
    if (hasInsecureLinuxBackend()) return false;

    try {
      const ciphertext = await readFile(tokenPath);
      if (ciphertext.length === 0 || usesLinuxFallback(ciphertext)) {
        throw new Error();
      }
      const { result } = await safeStorage.decryptStringAsync(ciphertext);
      return apiTokenSchema.safeParse(result).success;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw new Error("Could not check the saved API token.");
    }
  });

  handle(SAVE_API_TOKEN_CHANNEL, async (args): Promise<SaveApiTokenResult> => {
    const token = apiTokenSchema.safeParse(args[0]);
    if (args.length !== 1 || !token.success) {
      throw new Error("Enter a valid API token.");
    }

    try {
      if (
        !hasInsecureLinuxBackend() &&
        (await safeStorage.isAsyncEncryptionAvailable())
      ) {
        const ciphertext = await safeStorage.encryptStringAsync(token.data);
        if (ciphertext.length > 0 && !usesLinuxFallback(ciphertext)) {
          const temporaryDirectory = await mkdtemp(join(userData, ".token-"));
          try {
            const temporaryPath = join(temporaryDirectory, "token.enc");
            await writeFile(temporaryPath, ciphertext, {
              mode: 0o600,
              flag: "wx",
            });
            await rename(temporaryPath, tokenPath);
          } finally {
            await rm(temporaryDirectory, {
              recursive: true,
              force: true,
            }).catch(() => {});
          }
          sessionToken = undefined;
          return "encrypted";
        }
      }

      await rm(tokenPath, { force: true });
      sessionToken = token.data;
      return "session";
    } catch {
      throw new Error("Could not save the API token.");
    }
  });
}
