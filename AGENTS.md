---
title: Agents
puppeteer:
  format: A4
  scale: 0.85
  printBackground: true
  margin:
    top: 20mm
    bottom: 15mm
    left: 15mm
    right: 15mm
  displayHeaderFooter: true
  headerTemplate: "<div></div>"
  footerTemplate: "<div></div>"
---

Thoughtzip is a Linux-first desktop app that turns an idea into a planned project folder, delivered as a zip.

## Start of every task

1. Read `PROGRESS.md` for the current phase and next task.
2. Read the matching section of `PLAN.md`.
3. Work only on the current phase unless the user says otherwise.

## Stack

The project uses Electron 45, TypeScript, React with Vite and Tailwind CSS, Zod, ESLint, Prettier, Vitest, Playwright, and electron-builder. yazl and fast-xml-parser will be added when their features need them.

Supporting dependencies include React DOM, the Vite plugins for React and Tailwind, Node and React type declarations, and typescript-eslint.

The app is written in TypeScript. Projects that the app **generates** default to JavaScript on Node. Do not mix these up.

This file guides work on Thoughtzip itself. The `AGENTS.md` that Thoughtzip writes into a user's zip is a separate template.

## Commands

Use pnpm only and keep `pnpm-lock.yaml` in sync with `package.json`. The development machine needs Node.js 24 or newer and pnpm. The project pins its pnpm version in `package.json`.

| Command | Purpose |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm dev` | Compile the Electron code and run the app against the local Vite dev server |
| `pnpm typecheck` | TypeScript check |
| `pnpm lint` | ESLint and Prettier check |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Build the app and test saving and reopening planner projects with Playwright and a desktop display |
| `pnpm build` | Build the Linux AppImage and .deb in `release/` |

The Linux packages use placeholder homepage and maintainer contact metadata. Replace these with project details before a public release.

## Layout

```text
src/
├── main/       # Electron window and native project and onboarding file dialogs
├── preload/    # Sandboxed bridge for project files, imports and onboarding pickers
├── renderer/   # React planner form, reusable fields and Tailwind entry point
└── core/       # Project schema, inferred types, file collection and IPC contracts
tests/
├── unit/       # Vitest tests for the project schema and window security settings
└── e2e/        # Playwright planner, onboarding save and reopen flows
```

Renderer imports can use `@/` for `src/renderer/` and `@core/` for `src/core/`. Build output goes to `dist/` and `release/`.

## Code rules

- Use TypeScript strict mode.
- `core/` imports nothing from Electron or React.
- Define each data shape once as a Zod schema and infer its type.
- Validate every IPC input and every file loaded from disk.
- Keep `schemaVersion` in saved project files.

## Security rules

- Keep sandbox and context isolation on, and Node integration off.
- Expose named functions through preload, never raw `ipcRenderer`.
- Use the asynchronous safeStorage API for tokens.
- If the Linux storage backend is `basic_text`, warn and keep the token in memory only.
- Never write tokens to logs, project files, exports or zips.
- Return only token presence to the renderer when reading token settings.
- Reject absolute paths and `..` in zip entries and generated paths relative to the output directory. The main process may use an absolute destination selected through a native file dialog.
- Confirm before overwriting existing user files.
- Call Ollama only from the main process at `http://localhost:11434`.
- Launch VS Code with `execFile` and an argument array.

## Scope

- Version 1 must plan and generate zips with networking off.
- Defer accounts, external AI calls, subscriptions and the component generator to Phase 6.
- Phase 4A stores a user-supplied AI API token without making API calls.
- Phase 4B uses Ollama and on-device models installed separately by the user. Preview AI drafts and save them only after the user approves.
- Phase 4C opens the generated folder in the user's installed VS Code. The integration is limited to launching the editor.
- Local AI and VS Code are optional. Planning, generation and exports must work without them.
- The locked feature is a disabled card only.
- If an open decision in `PLAN.md` blocks you, ask. Otherwise use its working assumption and note it.

## Definition of done

- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
- New logic in `core/` has tests.
- The phase's "Done when" check in `PLAN.md` is met before the phase is marked complete.
- `PROGRESS.md` is updated with what changed, what was verified and what is next.
- Ask before adding a dependency not listed under Stack.
