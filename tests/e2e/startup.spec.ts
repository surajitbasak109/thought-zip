import { mkdir, readdir, readFile } from "node:fs/promises";
import { _electron as electron, expect, test } from "@playwright/test";

test("the planner validates and saves a Topic name", async ({}, testInfo) => {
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
    const page = await app.firstWindow();
    await expect(page).toHaveTitle("Thoughtzip");
    await expect(
      page.getByRole("heading", { name: "Project planner" }),
    ).toBeVisible();
    await expect
      .poll(() =>
        app.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows().some((window) => window.isVisible()),
        ),
      )
      .toBe(true);

    const directory = testInfo.outputPath("projects");
    const blockedPath = testInfo.outputPath("projects", "blocked.json");
    const projectPath = testInfo.outputPath("projects", "project.json");
    await mkdir(blockedPath, { recursive: true });
    await app.evaluate(
      ({ dialog }, { blockedPath, projectPath }) => {
        const destinations = [undefined, blockedPath, projectPath];
        dialog.showSaveDialog = async () => {
          const filePath = destinations.shift();
          return { canceled: !filePath, filePath: filePath ?? "" };
        };
      },
      { blockedPath, projectPath },
    );

    const topicName = page.getByLabel("Topic name");
    const save = page.getByRole("button", { name: "Save", exact: true });
    await topicName.fill("   ");
    await save.click();
    await expect(topicName).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("alert")).toHaveText("Enter a topic name.");

    await expect(
      page.evaluate(() =>
        window.thoughtzip.saveProject({ schemaVersion: 1, topicName: " " }),
      ),
    ).rejects.toThrow("Invalid project data.");

    await topicName.fill("Garden planner");
    await save.click();
    await expect(save).toBeEnabled();
    await expect(page.getByRole("status")).toHaveCount(0);
    await expect(page.getByRole("alert")).toHaveCount(0);

    await save.click();
    await expect(page.getByRole("alert")).toContainText(
      "Couldn’t save the project.",
    );
    await expect(topicName).toHaveValue("Garden planner");

    await save.click();
    await expect(page.getByRole("status")).toHaveText("Saved project.json.");
    expect(JSON.parse(await readFile(projectPath, "utf8"))).toEqual({
      schemaVersion: 1,
      topicName: "Garden planner",
    });
    expect((await readdir(directory)).sort()).toEqual([
      "blocked.json",
      "project.json",
    ]);
  } finally {
    await app.close();
  }
});
