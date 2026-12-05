import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import {
  _electron as electron,
  expect,
  test as base,
  type ElectronApplication,
} from "@playwright/test";
import { getLanguagePreset } from "../../src/core/language-presets.js";
import { projectSchema } from "../../src/core/project.js";

const test = base.extend<{ desktop: ElectronApplication }>({
  desktop: async ({}, use) => {
    const executablePath = process.env.THOUGHTZIP_E2E_EXECUTABLE;
    const env = Object.fromEntries(
      Object.entries(process.env).filter(
        (entry): entry is [string, string] =>
          entry[0] !== "ELECTRON_RUN_AS_NODE" && entry[1] !== undefined,
      ),
    );
    const desktop = await electron.launch({
      executablePath,
      args: executablePath ? [] : ["."],
      chromiumSandbox: true,
      env,
    });

    try {
      expect(await desktop.evaluate(({ app }) => app.isPackaged)).toBe(
        Boolean(executablePath),
      );
      await use(desktop);
    } finally {
      await desktop.close();
    }
  },
});

test("the planner validates and saves a Topic name", async ({
  desktop: app,
}, testInfo) => {
  const page = await app.firstWindow();
  await expect(page).toHaveTitle("Thoughtzip");
  await expect(
    page.getByRole("heading", { name: "Project planner" }),
  ).toBeVisible();
  await page.getByText("Requirements", { exact: true }).click();
  await expect(page.getByLabel("Language", { exact: true })).toHaveValue(
    "javascript",
  );
  await expect(page.getByLabel("Runtime", { exact: true })).toHaveValue("node");
  await expect(page.getByLabel("Package manager", { exact: true })).toHaveValue(
    "pnpm",
  );
  await expect(page.getByLabel("Package name", { exact: true })).toHaveValue(
    "app",
  );
  await expect(page.getByLabel("Linux", { exact: true })).toBeChecked();
  await page.getByText("Help tree", { exact: true }).click();
  await expect(
    page.getByText("Directory structure describes folders and files to create"),
  ).toBeVisible();
  await page.getByText("View project JSON", { exact: true }).click();
  const preview = projectSchema.parse(
    JSON.parse(
      (await page.getByLabel("Project JSON preview").textContent()) ?? "",
    ),
  );
  expect(preview.topicName).toBe("Untitled project");
  expect(preview.technology?.stack.runtime).toBe("node");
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
    technology: {
      stack: {
        language: "javascript",
        runtime: "node",
        packageManager: "pnpm",
        framework: null,
        packages: [{ name: "app", libs: [], plugins: [] }],
        tools: ["ESLint", "Prettier"],
        platforms: ["desktop"],
        supportedOs: ["linux"],
        directoryStructure: [
          { type: "file", name: "README.md" },
          { type: "file", name: "package.json" },
          {
            type: "directory",
            name: "src",
            children: [{ type: "file", name: "index.js" }],
          },
        ],
      },
    },
  });
  expect((await readdir(directory)).sort()).toEqual([
    "blocked.json",
    "project.json",
  ]);
});

test("a saved project restores all planner answers", async ({
  desktop,
}, testInfo) => {
  const page = await desktop.firstWindow();
  const firstSave = testInfo.outputPath("first.json");
  const secondSave = testInfo.outputPath("second.json");
  const conversationFile = testInfo.outputPath("conversation.md");
  const planFile = testInfo.outputPath("current-plan.md");
  const progressFile = testInfo.outputPath("PROGRESS.md");
  const agentsFile = testInfo.outputPath("AGENTS.md");
  const importedConversation = "# Notes\nAssistant: Try a calendar.\n";
  const pastedConversation =
    "User: How do I start?\nAssistant: Track each planting.";
  await mkdir(testInfo.outputDir, { recursive: true });
  await writeFile(conversationFile, importedConversation);
  await writeFile(
    planFile,
    "# Garden planner plan\nKeep planting notes in one place.\n",
  );
  await writeFile(progressFile, "Phase 2 is underway.\n");
  await writeFile(agentsFile, "# Project rules\nUse pnpm.\n");
  await desktop.evaluate(
    ({ dialog }, paths) => {
      const saves = [paths.firstSave, paths.secondSave];
      const opens = [
        paths.conversationFile,
        paths.planFile,
        paths.agentsFile,
        paths.progressFile,
        paths.firstSave,
      ];
      dialog.showSaveDialog = async () => ({
        canceled: false,
        filePath: saves.shift() ?? "",
      });
      dialog.showOpenDialog = async () => {
        const path = opens.shift();
        return path
          ? { canceled: false, filePaths: [path] }
          : { canceled: true, filePaths: [] };
      };
      dialog.showMessageBox = async () => ({
        response: 1,
        checkboxChecked: false,
      });
    },
    {
      firstSave,
      secondSave,
      conversationFile,
      planFile,
      progressFile,
      agentsFile,
    },
  );

  const sections = [
    "Idea",
    "Onboarding files",
    "Requirements",
    "Product catalog",
    "Assistant conversations",
  ];
  for (const title of sections) {
    await page.getByText(title, { exact: true }).click();
  }
  await page
    .getByRole("button", { name: /Add library/ })
    .first()
    .click();
  await page
    .getByRole("button", { name: /Add plugin/ })
    .first()
    .click();
  await page.getByRole("button", { name: /Add product/ }).click();
  await page.getByRole("button", { name: /Add feature/ }).click();
  await page.getByRole("button", { name: /Add conversation/ }).click();
  await page.getByRole("button", { name: "Import text files" }).click();
  await expect(page.getByLabel("Conversation 2", { exact: true })).toHaveValue(
    importedConversation,
  );
  await page.getByRole("checkbox", { name: "Existing project plan" }).check();
  await page.getByRole("button", { name: "Choose file" }).click();
  await page.getByRole("checkbox", { name: "AGENTS.md instructions" }).check();
  await page.getByRole("button", { name: "Choose file" }).click();
  await page.getByRole("checkbox", { name: "Progress document" }).check();
  await page.getByRole("button", { name: "Choose file" }).click();

  const directoryStructure = [
    {
      type: "directory",
      name: "src",
      children: [{ type: "file", name: "index.js" }],
    },
  ];
  const presetAnswers = {
    "Package name": "app",
    "Library 1": "zod",
  };
  await page.getByRole("checkbox", { name: "No framework" }).uncheck();
  for (const [label, value] of Object.entries({
    ...presetAnswers,
    Framework: "React",
    "Plugin 1": "@vitejs/plugin-react",
  })) {
    await page
      .getByRole("combobox", {
        name: `Choose a preset for ${label.toLowerCase()}`,
        exact: true,
      })
      .selectOption(value);
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(value);
  }

  const typedAnswers = {
    "Topic name": " Garden planner ",
    "Why the idea came (optional)": "Planting notes are scattered.",
    "When the idea came": "Spring 2026",
    Problem: "I keep missing planting dates.",
    "Hard solution": "Build a calendar engine.",
    "Medium solution": "Use a spreadsheet.",
    "Easiest hybrid solution": "Use a calendar with local notes.",
    "Implementation strategy":
      "Start with planting history.\nAdd reminders later.",
    "Plugin 1": "custom-build-plugin",
    "Directory structure (JSON)": JSON.stringify(directoryStructure, null, 2),
    "Product name": "Planting calendar",
    Description: "Shows the next planting dates.",
    "Feature 1": "Monthly view",
    Status: "Planned",
    "Conversation 1": pastedConversation,
    "Conversation 2": importedConversation,
  };
  for (const [label, value] of Object.entries(typedAnswers)) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  const candidateAnswers = { ...typedAnswers, ...presetAnswers };
  await expect(
    page.getByText("current-plan.md", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("PROGRESS.md", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Existing project plan" }),
  ).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "AGENTS.md instructions" }),
  ).toBeChecked();
  await page.getByRole("checkbox", { name: "No framework" }).check();
  await expect(
    page.getByRole("combobox", { name: "Choose a preset for framework" }),
  ).toBeDisabled();
  await page.getByRole("checkbox", { name: "Linux" }).check();
  await page.getByRole("checkbox", { name: "Windows 11" }).check();

  const save = page.getByRole("button", { name: "Save", exact: true });
  await save.click();
  await expect(page.getByRole("status")).toHaveText("Saved first.json.");
  const saved = JSON.parse(await readFile(firstSave, "utf8"));
  expect(saved).toEqual({
    schemaVersion: 1,
    topicName: candidateAnswers["Topic name"],
    idea: {
      why: candidateAnswers["Why the idea came (optional)"],
      when: candidateAnswers["When the idea came"],
      how: {
        problem: candidateAnswers.Problem,
        hardSolution: candidateAnswers["Hard solution"],
        mediumSolution: candidateAnswers["Medium solution"],
        hybridSolution: candidateAnswers["Easiest hybrid solution"],
        implementationStrategy: candidateAnswers["Implementation strategy"],
      },
    },
    technology: {
      stack: {
        language: "javascript",
        runtime: "node",
        packageManager: "pnpm",
        framework: null,
        packages: [
          { name: "app", libs: ["zod"], plugins: ["custom-build-plugin"] },
        ],
        tools: ["ESLint", "Prettier"],
        platforms: ["desktop"],
        supportedOs: ["linux", "windows11"],
        directoryStructure,
      },
    },
    productCatalog: [
      {
        name: candidateAnswers["Product name"],
        description: candidateAnswers.Description,
        features: ["Monthly view"],
        status: "Planned",
      },
    ],
    assistantConversations: [pastedConversation, importedConversation],
    onboarding: {
      existingPlan: {
        selected: true,
        filename: "current-plan.md",
      },
      progressDocument: { selected: true, filename: "PROGRESS.md" },
      agentsInstructions: {
        selected: true,
        filename: "AGENTS.md",
      },
    },
  });
  expect(
    await readFile(
      testInfo.outputPath(
        "first.json.files/onboarding/existingPlan/current-plan.md",
      ),
      "utf8",
    ),
  ).toBe("# Garden planner plan\nKeep planting notes in one place.\n");
  expect(
    await readFile(
      testInfo.outputPath(
        "first.json.files/onboarding/progressDocument/PROGRESS.md",
      ),
      "utf8",
    ),
  ).toBe("Phase 2 is underway.\n");
  expect(
    await readFile(
      testInfo.outputPath(
        "first.json.files/onboarding/agentsInstructions/AGENTS.md",
      ),
      "utf8",
    ),
  ).toBe("# Project rules\nUse pnpm.\n");

  await page.reload();
  await expect(page.getByLabel("Topic name")).toHaveValue("");
  await page.getByRole("button", { name: "Open project" }).click();
  await expect(page.getByRole("status")).toHaveText("Opened first.json.");
  for (const title of sections) {
    await page.getByText(title, { exact: true }).click();
  }
  await expect(
    page.getByRole("checkbox", { name: "Existing project plan" }),
  ).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "AGENTS.md instructions" }),
  ).toBeChecked();
  await expect(
    page.getByText("current-plan.md", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("PROGRESS.md", { exact: true })).toBeVisible();
  for (const [label, value] of Object.entries(candidateAnswers)) {
    await expect(page.getByLabel(label, { exact: true })).toHaveValue(value);
  }
  await expect(
    page.getByRole("checkbox", { name: "No framework" }),
  ).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Linux" })).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Windows 11" }),
  ).toBeChecked();
  await save.click();
  await expect(page.getByRole("status")).toHaveText("Saved second.json.");
  const secondSaved = JSON.parse(await readFile(secondSave, "utf8"));
  expect(secondSaved).toEqual(saved);
  expect(
    await readFile(
      testInfo.outputPath(
        "first.json.files/onboarding/existingPlan/current-plan.md",
      ),
      "utf8",
    ),
  ).toBe("# Garden planner plan\nKeep planting notes in one place.\n");
});

test("language presets populate the stack and PHP can save a secondary runtime", async ({
  desktop,
}, testInfo) => {
  const page = await desktop.firstWindow();
  const projectPath = testInfo.outputPath("php-project.json");
  await mkdir(testInfo.outputDir, { recursive: true });
  await desktop.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath });
    dialog.showOpenDialog = async () => ({
      canceled: false,
      filePaths: [filePath],
    });
  }, projectPath);

  await page.getByLabel("Topic name").fill("Example Laravel app");
  await page.getByText("Requirements", { exact: true }).click();
  const language = page.getByRole("combobox", {
    name: "Choose a preset for language",
  });
  await language.selectOption({ label: "JavaScript" });
  await expect(page.getByLabel("Runtime", { exact: true })).toHaveValue("node");
  await expect(page.getByLabel("Package manager", { exact: true })).toHaveValue(
    "pnpm",
  );
  await expect(page.getByLabel("Framework", { exact: true })).toHaveValue(
    "React",
  );
  await expect(page.getByLabel("Tool 1", { exact: true })).toHaveValue(
    "Obsidian",
  );
  await expect(page.getByLabel("Library 4", { exact: true })).toHaveValue(
    "tailwindcss",
  );

  await language.selectOption({ label: "TypeScript" });
  await expect(page.getByLabel("Runtime", { exact: true })).toHaveValue("node");

  const additionalOptions = await language
    .locator(
      'option:not([disabled]):not([value="javascript"]):not([value="typescript"]):not([value="php"])',
    )
    .evaluateAll((options) =>
      options.map((option) => (option as HTMLOptionElement).value),
    );
  expect(additionalOptions).toHaveLength(11);
  for (const option of additionalOptions) {
    const preset = getLanguagePreset(option)!;
    await language.selectOption(option);
    await expect(page.getByLabel("Runtime", { exact: true })).toHaveValue(
      preset.runtime[0],
    );
    await expect(
      page.getByLabel("Package manager", { exact: true }),
    ).toHaveValue(preset.packageManager[0]);
    await expect(page.getByLabel("Framework", { exact: true })).toHaveValue(
      preset.framework[0],
    );
    await expect(page.getByLabel("Library 1", { exact: true })).toHaveValue(
      preset.libraries[0],
    );
  }

  await language.selectOption({ label: "PHP" });
  await expect(page.getByLabel("Runtime", { exact: true })).toHaveValue(
    "PHP Server",
  );
  await expect(page.getByLabel("Package manager", { exact: true })).toHaveValue(
    "Composer",
  );
  await expect(page.getByLabel("Framework", { exact: true })).toHaveValue(
    "Laravel",
  );
  await expect(page.getByLabel("Library 2", { exact: true })).toHaveValue(
    "nuwave/lighthouse",
  );
  await expect(page.getByLabel("Tool 10", { exact: true })).toHaveValue(
    "MySQL",
  );
  const secondary = page.getByLabel("Secondary runtime (optional)", {
    exact: true,
  });
  await expect(secondary).toHaveValue("");
  await page
    .getByRole("combobox", {
      name: "Choose a preset for secondary runtime (optional)",
    })
    .selectOption({ label: "Node.js" });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Saved php-project.json.");
  expect(JSON.parse(await readFile(projectPath, "utf8"))).toMatchObject({
    technology: {
      stack: {
        language: "php",
        runtime: "PHP Server",
        secondaryRuntime: "node",
      },
    },
  });

  await page.reload();
  await page.getByRole("button", { name: "Open project" }).click();
  await expect(page.getByRole("status")).toHaveText("Opened php-project.json.");
  await page.getByText("Requirements", { exact: true }).click();
  await expect(secondary).toHaveValue("node");
});

test("generates both ZIP layouts and exports conversations in four formats", async ({
  desktop,
}, testInfo) => {
  const page = await desktop.firstWindow();
  const projectZip = testInfo.outputPath("garden-planner.zip");
  const directoryZip = testInfo.outputPath("current-directory.zip");
  const jsonPath = testInfo.outputPath("conversations.json");
  const xmlPath = testInfo.outputPath("conversations.xml");
  const htmlPath = testInfo.outputPath("conversations.html");
  const pdfPath = testInfo.outputPath("conversations.pdf");
  const paths = [
    projectZip,
    directoryZip,
    jsonPath,
    xmlPath,
    htmlPath,
    pdfPath,
  ];
  const layouts = [0, 1];
  await mkdir(testInfo.outputDir, { recursive: true });
  await desktop.evaluate(
    ({ dialog }, { paths, layouts }) => {
      dialog.showSaveDialog = async () => {
        const filePath = paths.shift();
        return filePath
          ? { canceled: false, filePath }
          : { canceled: true, filePath: "" };
      };
      dialog.showMessageBox = async () => ({
        response: layouts.shift() ?? 0,
        checkboxChecked: false,
      });
    },
    { paths, layouts },
  );

  await page.getByLabel("Topic name").fill("Garden Planner");
  await page.getByText("Requirements", { exact: true }).click();
  const structure = page.getByLabel("Directory structure (JSON)", {
    exact: true,
  });
  const entries = JSON.parse(await structure.inputValue());
  await structure.fill(
    JSON.stringify(
      [...entries, { type: "file", name: "worksheet.txt" }],
      null,
      2,
    ),
  );
  await page.getByText("Assistant conversations", { exact: true }).click();
  await page.getByRole("button", { name: /Add conversation/ }).click();
  const conversation =
    "User: <script>alert('hi')</script>\nAssistant: Keep notes.";
  await page.getByLabel("Conversation 1", { exact: true }).fill(conversation);

  await page
    .getByRole("button", { name: "Review & export", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Ready to export" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Generate ZIP" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Created garden-planner.zip.",
  );
  const projectEntries = execFileSync("unzip", ["-Z1", projectZip], {
    encoding: "utf8",
  }).split("\n");
  expect(projectEntries).toContain("garden-planner/README.md");
  expect(projectEntries).toContain("garden-planner/project.json");
  expect(projectEntries).toContain("garden-planner/PLAN.md");
  expect(projectEntries).toContain("garden-planner/src/index.js");
  expect(projectEntries).toContain("garden-planner/worksheet.txt");
  expect(projectEntries).toContain(
    "garden-planner/conversations/conversations.pdf",
  );
  expect(
    execFileSync(
      "unzip",
      ["-p", projectZip, "garden-planner/conversations/conversations.html"],
      { encoding: "utf8" },
    ),
  ).toContain("&lt;script&gt;");
  expect(
    execFileSync("unzip", [
      "-p",
      projectZip,
      "garden-planner/conversations/conversations.pdf",
    ])
      .subarray(0, 5)
      .toString(),
  ).toBe("%PDF-");
  const folderExtraction = testInfo.outputPath("folder-extraction");
  await mkdir(folderExtraction, { recursive: true });
  execFileSync("unzip", ["-q", projectZip, "-d", folderExtraction]);
  expect(
    await readFile(
      join(folderExtraction, "garden-planner/project.json"),
      "utf8",
    ),
  ).toContain('"topicName": "Garden Planner"');

  await page.getByRole("button", { name: "Generate ZIP" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Created current-directory.zip.",
  );
  const flatEntries = execFileSync("unzip", ["-Z1", directoryZip], {
    encoding: "utf8",
  }).split("\n");
  expect(flatEntries).toContain("README.md");
  expect(flatEntries).toContain("project.json");
  expect(flatEntries).toContain("src/index.js");
  expect(flatEntries).toContain("worksheet.txt");
  expect(flatEntries).not.toContain("garden-planner/README.md");
  const flatExtraction = testInfo.outputPath("flat-extraction");
  await mkdir(flatExtraction, { recursive: true });
  execFileSync("unzip", ["-q", directoryZip, "-d", flatExtraction]);
  expect(
    await readFile(join(flatExtraction, "project.json"), "utf8"),
  ).toContain('"topicName": "Garden Planner"');

  for (const [format, path] of [
    ["JSON", jsonPath],
    ["XML", xmlPath],
    ["HTML", htmlPath],
    ["PDF", pdfPath],
  ]) {
    await page.getByRole("button", { name: `Export ${format}` }).click();
    await expect(page.getByRole("status")).toHaveText(
      `Exported conversations.${format.toLowerCase()}.`,
    );
    if (format === "PDF") {
      expect((await readFile(path)).subarray(0, 5).toString()).toBe("%PDF-");
    } else {
      const exported = await readFile(path, "utf8");
      if (format === "JSON") {
        expect(JSON.parse(exported).conversations[0].text).toBe(conversation);
      } else if (format === "HTML") {
        expect(exported).toContain("&lt;script&gt;");
      } else {
        expect(exported).toContain("&lt;script&gt;");
      }
    }
  }
});

test("opening a draft preserves unsaved work until replacement is confirmed", async ({
  desktop,
}, testInfo) => {
  const page = await desktop.firstWindow();
  const legacyPath = testInfo.outputPath("legacy.json");
  const brokenPath = testInfo.outputPath("broken.json");
  const incompatiblePath = testInfo.outputPath("incompatible.json");
  await mkdir(testInfo.outputDir, { recursive: true });
  await writeFile(
    legacyPath,
    JSON.stringify({ schemaVersion: 1, topicName: "Earlier draft" }),
  );
  await writeFile(brokenPath, "{ broken");
  await writeFile(
    incompatiblePath,
    JSON.stringify({ schemaVersion: 2, topicName: "Unsupported draft" }),
  );
  await desktop.evaluate(
    ({ dialog }, paths) => {
      const selections = [
        undefined,
        paths.brokenPath,
        paths.incompatiblePath,
        paths.legacyPath,
        paths.legacyPath,
      ];
      const confirmations = [0, 1];
      dialog.showOpenDialog = async () => {
        const file = selections.shift();
        return { canceled: !file, filePaths: file ? [file] : [] };
      };
      dialog.showMessageBox = async () => ({
        response: confirmations.shift() ?? 0,
        checkboxChecked: false,
      });
    },
    { legacyPath, brokenPath, incompatiblePath },
  );

  const topicName = page.getByLabel("Topic name");
  const open = page.getByRole("button", { name: "Open project" });
  await topicName.fill("Unsaved topic");
  await open.click();
  await expect(topicName).toHaveValue("Unsaved topic");
  await expect(page.getByRole("alert")).toHaveCount(0);
  for (let index = 0; index < 2; index += 1) {
    await open.click();
    await expect(page.getByRole("alert")).toHaveText(
      "This file isn’t a valid Thoughtzip project.",
    );
    await expect(topicName).toHaveValue("Unsaved topic");
  }
  await open.click();
  await expect(open).toBeEnabled();
  await expect(topicName).toHaveValue("Unsaved topic");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await open.click();
  await expect(page.getByRole("status")).toHaveText("Opened legacy.json.");
  await expect(topicName).toHaveValue("Earlier draft");
});

test("opens an extracted project folder with VS Code and keeps saving available without it", async ({
  desktop,
}, testInfo) => {
  const page = await desktop.firstWindow();
  const zipPath = testInfo.outputPath("garden.zip");
  const extraction = testInfo.outputPath("Extracted projects; test");
  const folder = join(extraction, "garden-planner");
  const stubBin = testInfo.outputPath("bin");
  const emptyBin = testInfo.outputPath("empty-bin");
  const argsPath = testInfo.outputPath("code-args");
  const savedProject = testInfo.outputPath("saved.json");
  for (const directory of [extraction, stubBin, emptyBin]) {
    await mkdir(directory, { recursive: true });
  }
  await writeFile(
    join(stubBin, "code"),
    '#!/bin/sh\nprintf \'%s\\0\' "$@" > "$THOUGHTZIP_TEST_CODE_ARGS"\n',
    { mode: 0o700 },
  );

  await desktop.evaluate(
    ({ dialog }, paths) => {
      const destinations = [paths.zipPath, paths.savedProject];
      dialog.showSaveDialog = async () => ({
        canceled: false,
        filePath: destinations.shift() ?? "",
      });
      dialog.showMessageBox = async () => ({
        response: 0,
        checkboxChecked: false,
      });
      const folders = [null, paths.zipPath, paths.folder, paths.folder];
      dialog.showOpenDialog = async (
        _window: Electron.BaseWindow | Electron.OpenDialogOptions,
        options?: Electron.OpenDialogOptions,
      ) => {
        if (!options?.properties?.includes("openDirectory"))
          throw new Error("Expected a folder picker.");
        const filePath = folders.shift();
        return { canceled: !filePath, filePaths: filePath ? [filePath] : [] };
      };
      process.env.PATH = paths.emptyBin;
      process.env.THOUGHTZIP_TEST_CODE_ARGS = paths.argsPath;
    },
    { zipPath, savedProject, folder, emptyBin, argsPath },
  );

  await page.getByLabel("Topic name").fill("Garden Planner");
  await page
    .getByRole("button", { name: "Review & export", exact: true })
    .click();
  await page.getByRole("button", { name: "Generate ZIP", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Created garden.zip.");
  execFileSync("unzip", ["-q", zipPath, "-d", extraction]);
  await desktop.evaluate((_electron, path) => {
    process.env.PATH = path;
  }, stubBin);

  const open = page.getByRole("button", {
    name: "Open in VS Code",
    exact: true,
  });
  for (const width of [360, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(open).toBeVisible();
    await expect
      .poll(() =>
        open.evaluate((button) => {
          const { left, right } = button.getBoundingClientRect();
          return left >= 0 && right <= document.documentElement.clientWidth;
        }),
      )
      .toBe(true);
  }
  await open.click();
  await expect(open).toBeEnabled();
  await expect(readFile(argsPath)).rejects.toHaveProperty("code", "ENOENT");

  await open.click();
  await expect(page.getByRole("alert")).toHaveText(
    "Choose an existing project folder.",
  );
  await expect(readFile(argsPath)).rejects.toHaveProperty("code", "ENOENT");

  await open.click();
  await expect(page.getByText("Opened the folder in VS Code.")).toBeVisible();
  expect((await readFile(argsPath, "utf8")).split("\0")).toEqual([
    "--",
    folder,
    "",
  ]);

  await desktop.evaluate((_electron, path) => {
    process.env.PATH = path;
  }, emptyBin);
  await open.click();
  await expect(page.getByRole("alert")).toContainText(
    "code command wasn’t found",
  );
  await page
    .getByRole("button", { name: "Back to planner", exact: true })
    .click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved saved.json.")).toBeVisible();
  expect(
    projectSchema.parse(JSON.parse(await readFile(savedProject, "utf8")))
      .topicName,
  ).toBe("Garden Planner");
});

test("reviews an export and returns to the editable planner", async ({
  desktop,
}) => {
  const page = await desktop.firstWindow();
  const review = page.getByRole("button", {
    name: "Review & export",
    exact: true,
  });
  await review.click();
  await expect(page.getByRole("alert")).toHaveText("Enter a topic name.");
  const topic = page.getByLabel("Topic name");
  await topic.fill("Release checklist");
  await review.click();

  const heading = page.getByRole("heading", { name: "Ready to export" });
  await expect(heading).toBeFocused();
  await expect(
    page.getByText("Release checklist", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Connect your account" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Export JSON", exact: true }),
  ).toHaveCount(0);

  for (const width of [360, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    await expect
      .poll(() =>
        page
          .getByRole("region", { name: "Ready to export" })
          .evaluate((section) => section.scrollWidth - section.clientWidth),
      )
      .toBe(0);
  }

  await page
    .getByRole("button", { name: "Back to planner", exact: true })
    .click();
  await expect(review).toBeFocused();
  await expect(topic).toHaveValue("Release checklist");
});
