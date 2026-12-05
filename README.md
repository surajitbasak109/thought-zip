# Thoughtzip

Thoughtzip is a Linux-first desktop app that turns an idea into a planned project folder and exports it as a ZIP. You can save and reopen project plans, attach existing planning documents, preview requirements as JSON, and export conversations as JSON, XML, HTML, or PDF. Planning, ZIP generation, and exports work offline.

## Run locally

Use Linux with a desktop session, Node.js 24 or newer, and the pnpm version pinned in [`package.json`](package.json).

```sh
pnpm install
pnpm exec install-electron
pnpm dev
```

`pnpm dev` compiles the Electron main process and preload, starts Vite on loopback, and opens the desktop app. Vite reloads renderer changes during development. Restart `pnpm dev` after changing the main process or preload.

For a quick smoke test, enter a topic name, save the project, reopen the JSON file, and select **Generate ZIP**. Extract the archive to check the generated project files.

## Test and build

| Command              | What it runs                                                 |
| -------------------- | ------------------------------------------------------------ |
| `pnpm typecheck`     | TypeScript checks for the renderer, tests, and Electron code |
| `pnpm lint`          | ESLint and Prettier checks                                   |
| `pnpm test`          | Vitest unit tests                                            |
| `pnpm test:e2e`      | Builds the app and runs Playwright desktop tests             |
| `pnpm run build:app` | Compiles the app into `dist/`                                |
| `pnpm build`         | Builds Linux AppImage and `.deb` installers into `release/`  |

The desktop tests need access to a Linux display. To include the encrypted token restart test, run `THOUGHTZIP_E2E_SECRET_STORE=gnome-libsecret pnpm test:e2e` in a session with an unlocked GNOME Keyring. The session-only token test runs by default.

Before publishing Linux installers, replace the placeholder homepage and maintainer contact in [`package.json`](package.json) and [`electron-builder.yml`](electron-builder.yml).

## Code layout

| Path                             | Responsibility                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| [`src/main/`](src/main/)         | Electron windows, native file dialogs, disk operations, and token storage             |
| [`src/preload/`](src/preload/)   | Sandboxed bridge that exposes named operations to the renderer                        |
| [`src/renderer/`](src/renderer/) | React planner and settings, styled with Tailwind CSS and built with Vite              |
| [`src/core/`](src/core/)         | Zod schemas, project defaults, ZIP generation, export formatting, and IPC contracts   |
| [`tests/unit/`](tests/unit/)     | Vitest tests for project logic and security settings                                  |
| [`tests/e2e/`](tests/e2e/)       | Playwright tests for saving, reopening, generating ZIPs, exporting, and token storage |

Thoughtzip is written in TypeScript. Generated projects default to JavaScript on Node.js. In the renderer, `@/` resolves to `src/renderer/` and `@core/` resolves to `src/core/`.

## Contribute

Start with [`PROGRESS.md`](PROGRESS.md) for the current phase, [`PLAN.md`](PLAN.md) for its acceptance criteria, and [`AGENTS.md`](AGENTS.md) for code and security rules. Run typechecking, linting, and unit tests before opening a change. Run the desktop tests when you change a user-facing flow.
