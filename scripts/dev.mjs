import { spawn } from "node:child_process";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1" } });

try {
  await server.listen();

  const rendererUrl = server.resolvedUrls?.local[0];
  if (!rendererUrl) {
    throw new Error("Vite did not report a local renderer URL.");
  }

  const env = { ...process.env, THOUGHTZIP_DEV_RENDERER_URL: rendererUrl };
  delete env.ELECTRON_RUN_AS_NODE;
  const electron = spawn("electron", ["."], { env, stdio: "inherit" });

  process.once("SIGINT", () => electron.kill("SIGINT"));
  process.once("SIGTERM", () => electron.kill("SIGTERM"));
  process.exitCode = await new Promise((resolve, reject) => {
    electron.once("error", reject);
    electron.once("close", (code, signal) => {
      resolve(code ?? (signal === "SIGINT" ? 130 : 143));
    });
  });
} finally {
  await server.close();
}
