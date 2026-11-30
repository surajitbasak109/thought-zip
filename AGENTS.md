# AGENTS.md: Thoughtzip

Thoughtzip is a Linux-first desktop app that turns an idea into a planned project folder, delivered as a zip.

## Start of every task

1. Read `PROGRESS.md` for the current phase and next task.
2. Read the matching section of `PLAN.md`.
3. Work only on the current phase unless the user says otherwise.

## Stack

Phase 0 uses Electron 45, TypeScript, React with Vite and Tailwind CSS, ESLint, Prettier, Vitest, Playwright, and electron-builder. Zod, yazl, and fast-xml-parser remain part of the planned stack and will be added when their features need them.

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
| `pnpm test:e2e` | Build the app and run the Playwright window smoke test with a desktop display |
| `pnpm build` | Build the Linux AppImage and .deb in `release/` |

The Linux packages use placeholder homepage and maintainer contact metadata. Replace these with project details before a public release.

## Layout

```text
src/
├── main/       # Electron entry point and window options
├── preload/    # Sandboxed preload entry point, reserved for the bridge
├── renderer/   # Empty React shell and Tailwind entry point
└── core/       # Reserved for schemas, defaults, generator, and exporters
tests/
├── unit/       # Vitest window security settings test
└── e2e/        # Playwright Linux window smoke test
```

Renderer imports can use `@/` as an alias for `src/renderer/`. Build output goes to `dist/` and `release/`.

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
- Reject absolute paths and `..` in zip entry names.

## Scope

- Version 1 must plan and generate zips with networking off.
- Do not build accounts, AI calls, subscriptions or the component generator. They are Phase 6.
- The locked feature is a disabled card only.
- If an open decision in `PLAN.md` blocks you, ask. Otherwise use its working assumption and note it.

## Definition of done

- `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.
- New logic in `core/` has tests.
- The phase's "Done when" check in `PLAN.md` is met before the phase is marked complete.
- `PROGRESS.md` is updated with what changed, what was verified and what is next.
- Ask before adding a dependency not listed under Stack.
