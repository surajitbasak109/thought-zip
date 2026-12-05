import { spawn } from "node:child_process";
import { readFile, rm, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import {
  chromium,
  _electron as electron,
  expect,
  test,
} from "@playwright/test";

const exampleToken = "example-token-for-offline-test";
const secretStore = process.env.THOUGHTZIP_E2E_SECRET_STORE;

async function launchWithBasicBackend(profile: string) {
  const executablePath = process.env.THOUGHTZIP_E2E_EXECUTABLE;
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] =>
        entry[0] !== "ELECTRON_RUN_AS_NODE" && entry[1] !== undefined,
    ),
  );
  const desktop = await electron.launch({
    executablePath,
    args: [
      ...(executablePath ? [] : ["."]),
      `--user-data-dir=${profile}`,
      "--password-store=basic",
    ],
    chromiumSandbox: true,
    env,
  });
  await desktop.firstWindow();
  await desktop.evaluate(({ session }) => {
    session.defaultSession.enableNetworkEmulation({ offline: true });
  });
  return desktop;
}

async function launchWithSecretStore(profile: string, passwordStore: string) {
  // Playwright's Electron loader forces --password-store=basic.
  const packagedApp = process.env.THOUGHTZIP_E2E_EXECUTABLE;
  const executable =
    packagedApp ?? (createRequire(import.meta.url)("electron") as string);
  const portFile = join(profile, "DevToolsActivePort");
  await rm(portFile, { force: true });
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const child = spawn(
    executable,
    [
      "--remote-debugging-port=0",
      "--disable-features=DbusSecretPortal",
      `--user-data-dir=${profile}`,
      `--password-store=${passwordStore}`,
      ...(packagedApp ? [] : ["."]),
    ],
    { env, stdio: "ignore" },
  );
  const closed = new Promise<void>((resolve, reject) => {
    child.once("close", () => resolve());
    child.once("error", reject);
  });
  const stop = async () => {
    child.kill();
    await closed;
  };

  try {
    let port = "";
    await Promise.race([
      closed.then(() => {
        throw new Error("Electron exited before opening the test window.");
      }),
      expect
        .poll(async () => {
          const address = await readFile(portFile, "utf8").catch(() => "");
          port = address.split("\n", 1)[0];
          return port;
        })
        .toMatch(/^\d+$/),
    ]);
    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
    const [context] = browser.contexts();
    const page = context.pages()[0] ?? (await context.waitForEvent("page"));
    await expect(page).toHaveTitle("Thoughtzip");
    await context.setOffline(true);
    return {
      page,
      close: async () => {
        await browser.close().finally(stop);
      },
    };
  } catch (error) {
    await stop();
    throw error;
  }
}

test("keeps a token only for the session with the basic Linux backend", async ({}, testInfo) => {
  const profile = testInfo.outputPath("profile");
  let desktop = await launchWithBasicBackend(profile);
  try {
    expect(
      await desktop.evaluate(({ safeStorage }) =>
        safeStorage.getSelectedStorageBackend(),
      ),
    ).toBe("basic_text");
    const page = await desktop.firstWindow();
    await page.getByText("AI token settings").click();
    await expect(page.getByRole("status")).toHaveText("No token is set.");
    const token = page.getByLabel("AI API token", { exact: true });
    await expect(
      page.evaluate(() => window.thoughtzip.saveApiToken(" ")),
    ).rejects.toThrow("Enter a valid API token.");

    for (const width of [360, 1200]) {
      await page.setViewportSize({ width, height: 800 });
      const panel = page
        .locator("details")
        .filter({ hasText: "AI token settings" });
      await expect
        .poll(() =>
          panel.evaluate(
            (element) => element.scrollWidth - element.clientWidth,
          ),
        )
        .toBe(0);
    }

    await token.fill(exampleToken);
    await page.getByRole("button", { name: "Save token", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(
      "cleared when you quit",
    );
    await expect(token).toHaveValue("");
    expect(await page.evaluate(() => window.thoughtzip.hasApiToken())).toBe(
      true,
    );
    await expect(stat(join(profile, "ai-token.enc"))).rejects.toHaveProperty(
      "code",
      "ENOENT",
    );

    await page.reload();
    await page.getByText("AI token settings").click();
    await expect(page.getByRole("status")).toHaveText("An API token is set.");
    expect(await page.evaluate(() => window.thoughtzip.hasApiToken())).toBe(
      true,
    );
    await desktop.close();
    desktop = await launchWithBasicBackend(profile);
    const reopened = await desktop.firstWindow();
    expect(await reopened.evaluate(() => window.thoughtzip.hasApiToken())).toBe(
      false,
    );
  } finally {
    await desktop.close();
  }
});

test("persists an encrypted token across a restart with a Linux secret store", async ({}, testInfo) => {
  test.skip(
    !secretStore,
    "Set THOUGHTZIP_E2E_SECRET_STORE to use an unlocked Linux secret store.",
  );
  if (!secretStore) return;
  const profile = testInfo.outputPath("profile");
  let desktop = await launchWithSecretStore(profile, secretStore);
  try {
    const { page } = desktop;
    await page.getByText("AI token settings").click();
    await page.getByLabel("AI API token", { exact: true }).fill(exampleToken);
    await page.getByRole("button", { name: "Save token", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText(
      "An encrypted token is saved.",
    );

    const encrypted = await readFile(join(profile, "ai-token.enc"));
    expect(encrypted.includes(Buffer.from(exampleToken))).toBe(false);
    expect(encrypted.subarray(0, 3).toString()).not.toBe("v10");
    expect((await stat(join(profile, "ai-token.enc"))).mode & 0o777).toBe(
      0o600,
    );
    await desktop.close();
    desktop = await launchWithSecretStore(profile, secretStore);
    const { page: reopened } = desktop;
    await reopened.getByText("AI token settings").click();
    await expect(reopened.getByRole("status")).toHaveText(
      "An API token is set.",
    );
    await expect(
      reopened.getByLabel("AI API token", { exact: true }),
    ).toHaveValue("");
  } finally {
    await desktop.close();
  }
});
