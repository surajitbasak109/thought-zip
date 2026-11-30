import { _electron as electron, expect, test } from "@playwright/test";

test("Thoughtzip opens an empty window", async () => {
  const executablePath = process.env.THOUGHTZIP_E2E_EXECUTABLE;
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] =>
        entry[0] !== "ELECTRON_RUN_AS_NODE" && entry[1] !== undefined,
    ),
  );
  const app = await electron.launch({
    executablePath,
    args: executablePath ? [] : ["."],
    chromiumSandbox: true,
    env,
  });

  try {
    expect(await app.evaluate(({ app }) => app.isPackaged)).toBe(
      Boolean(executablePath),
    );
    const window = await app.firstWindow();
    await expect(window).toHaveTitle("Thoughtzip");
    await expect(window.locator("#root")).toBeEmpty();
    await expect
      .poll(() =>
        app.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows().some((window) => window.isVisible()),
        ),
      )
      .toBe(true);
  } finally {
    await app.close();
  }
});
