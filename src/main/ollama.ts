import { request } from "node:http";
import {
  createDraftPrompt,
  ollamaDraftSchema,
  ollamaModelsSchema,
  type GenerateLocalDraftInput,
} from "../core/local-drafts.js";

export async function listLocalDraftModels() {
  return ollamaModelsSchema.parse(await requestOllama("/api/tags"));
}

export async function generateOllamaDraft({
  model,
  context,
}: GenerateLocalDraftInput) {
  const installed = await listLocalDraftModels();
  if (!installed.includes(model)) {
    throw new Error("Select an installed local model.");
  }
  const payload = await requestOllama("/api/generate", {
    model,
    ...createDraftPrompt(context),
    stream: false,
    think: false,
    options: { num_predict: 700 },
  });
  return ollamaDraftSchema.parse(payload).response;
}

function requestOllama(endpoint: "/api/tags" | "/api/generate", body?: object) {
  return new Promise<unknown>((resolve, reject) => {
    const payload = body && JSON.stringify(body);
    const outgoing = request(
      `http://localhost:11434${endpoint}`,
      {
        method: payload ? "POST" : "GET",
        agent: false,
        signal: AbortSignal.timeout(payload ? 180000 : 5000),
        headers: payload
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(payload),
            }
          : undefined,
      },
      async (response) => {
        try {
          if (response.statusCode !== 200) {
            response.destroy();
            throw new Error("Ollama returned an unsuccessful response.");
          }
          let total = 0;
          const chunks: Buffer[] = [];
          for await (const chunk of response) {
            total += chunk.length;
            if (total > 1024 * 1024) {
              throw new Error("Ollama returned too much data.");
            }
            chunks.push(chunk);
          }
          resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        } catch (error) {
          reject(error);
        }
      },
    );
    outgoing.once("error", reject);
    outgoing.end(payload);
  });
}
