import type { Project } from "./project.js";

type Stack = NonNullable<Project["technology"]>["stack"];
type Choices = readonly [string, ...string[]];
type LanguagePreset = {
  runtime: Choices;
  packageManager: Choices;
  framework: Choices;
  tools: Choices;
  libraries: Choices;
  extraLibraries: readonly string[];
};

const commonTools = [
  "Obsidian",
  "zsh",
  "Bash",
  "Kate",
  "Python 3",
  "Codex",
  "Ollama",
  "Claude",
] as const;

const javascript = {
  runtime: ["node", "deno", "bun", "browser"],
  packageManager: ["pnpm", "npm"],
  framework: [
    "React",
    "Next.js",
    "Vue",
    "Nuxt",
    "SvelteKit",
    "Angular",
    "Express",
  ],
  tools: commonTools,
  libraries: ["typescript", "date-fns", "lodash", "tailwindcss"],
  extraLibraries: ["axios", "zod"],
} as const;

const php = {
  runtime: ["PHP Server", "PHP CLI", "PHP-FPM"],
  packageManager: ["Composer", "pnpm", "npm"],
  framework: ["Laravel", "Symfony"],
  tools: [
    ...commonTools,
    "PHP",
    "MySQL",
    "PostgreSQL",
    "TablePlus",
    "phpMyAdmin",
    "Apache",
    "Redis",
    "Docker",
  ],
  libraries: [
    "laravel/framework",
    "nuwave/lighthouse",
    "barryvdh/laravel-dompdf",
  ],
  extraLibraries: ["guzzlehttp/guzzle", "phpunit/phpunit"],
} as const;

const native = "Native executable";

const languagePresets = new Map<string, LanguagePreset>([
  ["javascript", javascript],
  ["typescript", javascript],
  [
    "python",
    {
      runtime: ["CPython", "PyPy"],
      packageManager: ["uv", "pip", "Poetry"],
      framework: ["FastAPI", "Django", "Flask"],
      tools: [...commonTools, "Ruff", "pytest", "mypy"],
      libraries: ["fastapi", "pydantic", "httpx", "uvicorn"],
      extraLibraries: ["numpy", "pandas", "requests"],
    },
  ],
  [
    "rust",
    {
      runtime: [native, "WebAssembly"],
      packageManager: ["Cargo"],
      framework: ["Axum", "Actix Web", "Tauri"],
      tools: [...commonTools, "rustup", "rustfmt", "Clippy"],
      libraries: ["axum", "tokio", "serde", "serde_json"],
      extraLibraries: ["reqwest", "tracing"],
    },
  ],
  [
    "go",
    {
      runtime: ["Go native runtime"],
      packageManager: ["Go modules"],
      framework: ["Gin", "Echo", "Fiber"],
      tools: [...commonTools, "gofmt", "go vet", "Delve"],
      libraries: [
        "github.com/gin-gonic/gin",
        "github.com/spf13/cobra",
        "golang.org/x/sync",
      ],
      extraLibraries: ["github.com/stretchr/testify"],
    },
  ],
  [
    "java",
    {
      runtime: ["JVM"],
      packageManager: ["Maven", "Gradle"],
      framework: ["Spring Boot", "Quarkus", "Micronaut"],
      tools: [...commonTools, "JDK", "JUnit", "Checkstyle"],
      libraries: [
        "org.springframework.boot:spring-boot-starter-webmvc",
        "org.springframework.boot:spring-boot-starter-validation",
        "org.junit.jupiter:junit-jupiter",
      ],
      extraLibraries: ["org.slf4j:slf4j-api"],
    },
  ],
  [
    "kotlin",
    {
      runtime: ["JVM", "Kotlin/Native", "Kotlin/JS"],
      packageManager: ["Gradle", "Maven"],
      framework: ["Ktor", "Spring Boot", "Compose Multiplatform"],
      tools: [...commonTools, "JDK", "ktlint", "detekt"],
      libraries: [
        "io.ktor:ktor-server-core",
        "io.ktor:ktor-server-netty",
        "org.jetbrains.kotlinx:kotlinx-coroutines-core",
        "org.jetbrains.kotlinx:kotlinx-serialization-json",
      ],
      extraLibraries: ["io.ktor:ktor-server-test-host"],
    },
  ],
  [
    "c#",
    {
      runtime: [".NET"],
      packageManager: ["NuGet"],
      framework: ["ASP.NET Core", "Blazor", "Avalonia"],
      tools: [...commonTools, ".NET SDK", "dotnet format", "MSBuild"],
      libraries: ["Microsoft.EntityFrameworkCore", "Dapper", "Serilog"],
      extraLibraries: ["xunit", "Moq"],
    },
  ],
  [
    "c",
    {
      runtime: [native, "WebAssembly"],
      packageManager: ["vcpkg", "Conan"],
      framework: ["GTK 4", "SDL"],
      tools: [...commonTools, "GCC", "Clang", "CMake", "GDB"],
      libraries: ["gtk", "glib", "curl", "sqlite3"],
      extraLibraries: ["libuv", "zlib"],
    },
  ],
  [
    "c++",
    {
      runtime: [native, "WebAssembly"],
      packageManager: ["vcpkg", "Conan"],
      framework: ["Qt", "JUCE"],
      tools: [...commonTools, "GCC", "Clang", "CMake", "clang-format", "GDB"],
      libraries: ["qtbase", "fmt", "nlohmann-json", "spdlog"],
      extraLibraries: ["catch2", "boost-asio"],
    },
  ],
  [
    "swift",
    {
      runtime: [native],
      packageManager: ["Swift Package Manager"],
      framework: ["Vapor", "SwiftUI"],
      tools: [...commonTools, "swift test", "SwiftLint", "LLDB"],
      libraries: ["vapor", "swift-argument-parser", "swift-log"],
      extraLibraries: ["swift-nio", "swift-collections"],
    },
  ],
  [
    "dart",
    {
      runtime: ["Dart VM", "browser"],
      packageManager: ["pub"],
      framework: ["Flutter", "Shelf"],
      tools: [...commonTools, "Dart SDK", "Flutter DevTools", "dart format"],
      libraries: ["http", "go_router", "provider"],
      extraLibraries: ["test", "shared_preferences"],
    },
  ],
  [
    "ruby",
    {
      runtime: ["CRuby", "JRuby"],
      packageManager: ["Bundler", "RubyGems"],
      framework: ["Ruby on Rails", "Sinatra", "Hanami"],
      tools: [...commonTools, "rbenv", "RuboCop", "RSpec"],
      libraries: ["rails", "puma", "pg"],
      extraLibraries: ["rspec-rails", "sidekiq"],
    },
  ],
  ["php", php],
]);

export const languagePresetNames = [...languagePresets.keys()];

export function getLanguagePreset(language?: string) {
  return languagePresets.get(language?.trim().toLowerCase() ?? "");
}

function matchesDefaults(values: string[], defaults: readonly string[]) {
  return (
    values.length === defaults.length &&
    values.every((value, index) => value === defaults[index])
  );
}

export function applyLanguagePreset(stack: Stack, language: string): Stack {
  const preset = getLanguagePreset(language);
  if (!preset) {
    return { ...stack, language };
  }

  const previous = getLanguagePreset(stack.language);
  const [projectPackage] = stack.packages ?? [];
  const hasDefaultProjectTools = matchesDefaults(stack.tools ?? [], [
    "ESLint",
    "Prettier",
  ]);
  const hasDefaultProjectPackage =
    projectPackage?.name === "app" &&
    projectPackage.libs.length === 0 &&
    projectPackage.plugins.length === 0;
  const replaceTools =
    stack.tools === undefined ||
    hasDefaultProjectTools ||
    (previous && matchesDefaults(stack.tools, previous.tools));
  const replacePackages =
    stack.packages === undefined ||
    hasDefaultProjectPackage ||
    (previous &&
      stack.packages.length === 1 &&
      projectPackage.name === "app" &&
      projectPackage.plugins.length === 0 &&
      matchesDefaults(projectPackage.libs, previous.libraries));

  return {
    ...stack,
    language,
    runtime: preset.runtime[0],
    packageManager: preset.packageManager[0],
    framework: preset.framework[0],
    tools: replaceTools ? [...preset.tools] : stack.tools,
    packages: replacePackages
      ? [{ name: "app", libs: [...preset.libraries], plugins: [] }]
      : stack.packages,
  };
}
