import { readFile, writeFile } from "node:fs/promises";
import { _electron as electron, expect, test } from "@playwright/test";

test("reviews a draft from a real local model before saving Markdown", async ({}, testInfo) => {
  const model = process.env.THOUGHTZIP_E2E_OLLAMA_MODEL;
  test.skip(
    !model,
    "Set THOUGHTZIP_E2E_OLLAMA_MODEL to the name of an installed local model.",
  );
  if (!model) return;
  test.setTimeout(210000);
  const executablePath = process.env.THOUGHTZIP_E2E_EXECUTABLE;
  const destination = testInfo.outputPath("garden-plan.md");
  await writeFile(destination, "Existing plan\n");
  const desktop = await electron.launch({
    executablePath,
    args: [
      ...(executablePath ? [] : ["."]),
      `--user-data-dir=${testInfo.outputPath("profile")}`,
    ],
    chromiumSandbox: true,
    env: Object.fromEntries(
      Object.entries(process.env).filter(
        (entry): entry is [string, string] =>
          entry[0] !== "ELECTRON_RUN_AS_NODE" && entry[1] !== undefined,
      ),
    ),
  });
  try {
    await desktop.evaluate(({ dialog }, filePath) => {
      let selected = false;
      dialog.showSaveDialog = async () => {
        if (!selected) {
          selected = true;
          return { canceled: true, filePath: "" };
        }
        return { canceled: false, filePath };
      };
      let confirmed = false;
      dialog.showMessageBox = async () => {
        const response = confirmed ? 1 : 0;
        confirmed = true;
        return { response, checkboxChecked: false };
      };
    }, destination);
    const page = await desktop.firstWindow();
    await page.getByLabel("Topic name").fill("Offline garden planner");
    await page.getByText("Local AI draft", { exact: true }).click();
    await page.getByRole("button", { name: "Find local models" }).click();
    const panel = page.locator("details").filter({ hasText: "Local AI draft" });
    const selector = panel.getByLabel("Ollama model");
    await selector.selectOption(model);
    const approve = panel.getByRole("button", {
      name: "Approve and save draft",
    });
    await expect(approve).toHaveCount(0);
    await panel
      .getByRole("button", { name: "Generate draft", exact: true })
      .click();
    await expect(
      panel.getByRole("heading", { name: "Draft for Offline garden planner" }),
    ).toBeVisible({ timeout: 185000 });
    const preview = panel.locator("pre");
    const markdown = await preview.textContent();
    expect(markdown?.trim().length).toBeGreaterThan(20);

    for (const width of [360, 1200]) {
      await page.setViewportSize({ width, height: 800 });
      await expect
        .poll(() =>
          panel.evaluate(
            (element) => element.scrollWidth - element.clientWidth,
          ),
        )
        .toBe(0);
    }

    expect(await readFile(destination, "utf8")).toBe("Existing plan\n");
    await approve.click();
    await expect(approve).toBeEnabled();
    expect(await readFile(destination, "utf8")).toBe("Existing plan\n");
    await approve.click();
    await expect(approve).toBeEnabled();
    expect(await readFile(destination, "utf8")).toBe("Existing plan\n");
    await approve.click();
    await expect(panel.getByRole("status")).toHaveText("Saved garden-plan.md.");
    expect(await readFile(destination, "utf8")).toBe(markdown);
  } finally {
    await desktop.close();
  }
});
