import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import { dialog, type BrowserWindow } from "electron";
import {
  GENERATE_LOCAL_DRAFT_CHANNEL,
  LIST_DRAFT_MODELS_CHANNEL,
  SAVE_LOCAL_DRAFT_CHANNEL,
  draftIdSchema,
  generateLocalDraftInputSchema,
  type LocalDraftPreview,
} from "../core/local-drafts.js";
import { ensureExtension, writeChosenFile } from "./chosen-file.js";
import { generateOllamaDraft, listLocalDraftModels } from "./ollama.js";

export function registerLocalDrafts(
  window: BrowserWindow,
  rendererUrl: string,
) {
  const { webContents } = window;
  let preview: LocalDraftPreview | undefined;
  let working = false;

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
        throw new Error("Unrecognized local draft request.");
      }
      return handler(args);
    });
  }

  handle(LIST_DRAFT_MODELS_CHANNEL, async (args) => {
    if (args.length !== 0)
      throw new Error("Listing local models takes no input.");
    try {
      return await listLocalDraftModels();
    } catch {
      throw new Error("Could not list local Ollama models.");
    }
  });

  handle(GENERATE_LOCAL_DRAFT_CHANNEL, async (args) => {
    const input = generateLocalDraftInputSchema.safeParse(args[0]);
    if (args.length !== 1 || !input.success)
      throw new Error("Invalid draft request.");
    if (working) throw new Error("Another draft operation is in progress.");

    working = true;
    preview = undefined;
    try {
      const markdown = await generateOllamaDraft(input.data);
      preview = { id: randomUUID(), markdown };
      return preview;
    } catch {
      throw new Error(
        "Ollama could not generate a draft with the selected local model.",
      );
    } finally {
      working = false;
    }
  });

  handle(SAVE_LOCAL_DRAFT_CHANNEL, async (args) => {
    const id = draftIdSchema.safeParse(args[0]);
    if (
      args.length !== 1 ||
      !id.success ||
      !preview ||
      preview.id !== id.data
    ) {
      throw new Error("Generate a draft before saving it.");
    }
    if (working) throw new Error("Another draft operation is in progress.");

    working = true;
    try {
      const { canceled, filePath } = await dialog.showSaveDialog(window, {
        title: "Save approved draft",
        defaultPath: "project-draft.md",
        filters: [{ name: "Markdown files", extensions: ["md"] }],
      });
      if (canceled || !filePath) return null;
      const destination = ensureExtension(filePath, ".md");
      const saved = await writeChosenFile(
        window,
        destination,
        Buffer.from(preview.markdown, "utf8"),
      );
      if (!saved) return null;
      preview = undefined;
      return basename(destination);
    } catch {
      throw new Error("Could not save the approved draft.");
    } finally {
      working = false;
    }
  });
}
