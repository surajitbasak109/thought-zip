import { expect, test } from "vitest";
import {
  applyLanguagePreset,
  languagePresetNames,
} from "../../src/core/language-presets.js";
import { createDefaultProject, projectSchema } from "../../src/core/project.js";

test.each(["javascript", "typescript"])(
  "%s seeds the Node.js stack",
  (language) => {
    expect(applyLanguagePreset({}, language)).toEqual({
      language,
      runtime: "node",
      packageManager: "pnpm",
      framework: "React",
      tools: [
        "Obsidian",
        "zsh",
        "Bash",
        "Kate",
        "Python 3",
        "Codex",
        "Ollama",
        "Claude",
      ],
      packages: [
        {
          name: "app",
          libs: ["typescript", "date-fns", "lodash", "tailwindcss"],
          plugins: [],
        },
      ],
    });
  },
);

test("choosing a language replaces the untouched project-wide defaults", () => {
  const defaults = createDefaultProject().technology!.stack;
  expect(applyLanguagePreset(defaults, "javascript")).toMatchObject({
    tools: expect.arrayContaining(["Obsidian", "Claude"]),
    packages: [
      {
        name: "app",
        libs: expect.arrayContaining(["typescript", "tailwindcss"]),
        plugins: [],
      },
    ],
  });
});

test("switching languages refreshes lists that still match the earlier presets", () => {
  const stack = applyLanguagePreset(
    applyLanguagePreset({}, "javascript"),
    "php",
  );

  expect(stack).toMatchObject({
    language: "php",
    runtime: "PHP Server",
    packageManager: "Composer",
    framework: "Laravel",
    tools: expect.arrayContaining(["PHP", "MySQL", "Docker"]),
    packages: [
      {
        name: "app",
        libs: [
          "laravel/framework",
          "nuwave/lighthouse",
          "barryvdh/laravel-dompdf",
        ],
        plugins: [],
      },
    ],
  });
  expect(stack.secondaryRuntime).toBeUndefined();
  const draft = {
    schemaVersion: 1,
    topicName: "Laravel app",
    technology: { stack: { ...stack, secondaryRuntime: "node" } },
  };
  expect(projectSchema.parse(JSON.parse(JSON.stringify(draft)))).toEqual(draft);
});

test("switching languages preserves edited and explicitly cleared lists", () => {
  const starter = applyLanguagePreset({}, "javascript");
  const tools = ["My editor"];
  const packages = [{ name: "app", libs: ["my-library"], plugins: [] }];
  expect(
    applyLanguagePreset({ ...starter, tools, packages }, "php"),
  ).toMatchObject({
    runtime: "PHP Server",
    tools,
    packages,
  });
  expect(
    applyLanguagePreset({ ...starter, tools: [], packages: [] }, "php"),
  ).toMatchObject({
    tools: [],
    packages: [],
  });
});

const otherLanguageDefaults = [
  ["python", "CPython", "uv", "FastAPI", "Ruff", "fastapi"],
  ["rust", "Native executable", "Cargo", "Axum", "Clippy", "axum"],
  [
    "go",
    "Go native runtime",
    "Go modules",
    "Gin",
    "gofmt",
    "github.com/gin-gonic/gin",
  ],
  [
    "java",
    "JVM",
    "Maven",
    "Spring Boot",
    "JUnit",
    "org.springframework.boot:spring-boot-starter-webmvc",
  ],
  ["kotlin", "JVM", "Gradle", "Ktor", "ktlint", "io.ktor:ktor-server-core"],
  [
    "c#",
    ".NET",
    "NuGet",
    "ASP.NET Core",
    "MSBuild",
    "Microsoft.EntityFrameworkCore",
  ],
  ["c", "Native executable", "vcpkg", "GTK 4", "GCC", "gtk"],
  ["c++", "Native executable", "vcpkg", "Qt", "CMake", "qtbase"],
  [
    "swift",
    "Native executable",
    "Swift Package Manager",
    "Vapor",
    "LLDB",
    "vapor",
  ],
  ["dart", "Dart VM", "pub", "Flutter", "Flutter DevTools", "go_router"],
  ["ruby", "CRuby", "Bundler", "Ruby on Rails", "RuboCop", "rails"],
] as const;

test("the language picker includes all tested presets", () => {
  expect(new Set(languagePresetNames)).toEqual(
    new Set([
      "javascript",
      "typescript",
      "php",
      ...otherLanguageDefaults.map(([language]) => language),
    ]),
  );
});

test.each(otherLanguageDefaults)(
  "%s fills in its runtime, manager, framework, tools, and libraries",
  (language, runtime, packageManager, framework, tool, library) => {
    const stack = applyLanguagePreset(applyLanguagePreset({}, "php"), language);
    expect(stack).toMatchObject({
      language,
      runtime,
      packageManager,
      framework,
      tools: expect.arrayContaining([tool]),
      packages: [
        { name: "app", libs: expect.arrayContaining([library]), plugins: [] },
      ],
    });
    expect(stack.tools).not.toContain("phpMyAdmin");
  },
);

test("languages without a profile only replace the language", () => {
  const stack = { runtime: "CPython", packageManager: "uv" };
  expect(applyLanguagePreset(stack, "zig")).toEqual({
    ...stack,
    language: "zig",
  });
});
