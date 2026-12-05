---
title: PROGRESS: Thoughtzip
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

Last updated: 2026-12-05

## Status

- **Current phase:** 5. Release (implementation and package verification complete)
- **Next task:** Confirm the Debian maintainer contact before publishing the installers. Scope Phase 6 after version 1 feedback.
- **Blockers:** A confirmed maintainer contact is needed for public publishing.

## Phases

### 0. Setup

- [x] Create the repository and pnpm project
- [x] Add Electron, TypeScript, React and Vite
- [x] Add ESLint, Prettier, Vitest and Playwright
- [x] Done when: an empty window opens from a packaged Linux build

The x64 AppImage opened a visible, empty Thoughtzip window with Chromium sandboxing enabled in the Playwright launch. The host lacks FUSE, so the test used `APPIMAGE_EXTRACT_AND_RUN=1`. The x64 .deb built successfully and its package metadata was verified with `dpkg-deb --info`.

### 1. Planner

- [x] Write the Zod schema for the project JSON
- [x] Build the planner form, starting with Topic name, and save it
- [x] Add the remaining planner fields and reopen support
- [x] Done when: a saved project reopens with every answer intact

### 2. Onboarding

- [x] Add three checkboxes with file pickers
- [x] Add Save
- [x] Done when: selected files are validated and attached

The planner can attach an existing plan, progress document and `AGENTS.md`. The native picker accepts nonempty UTF-8 Markdown or text files. Saving writes the project JSON and copies attachments into its `<project filename>.files/onboarding/<kind>/` sidecar folder; reopening restores the selected files. Replacing a project or its attachments requires confirmation.

### 3. Requirements

- [x] Build the form and defaults
- [x] Add the help tree and JSON view
- [x] Done when: a blank form produces valid default JSON

The Requirements section starts with JavaScript on Node, pnpm, no framework or libraries, an `app` package, ESLint and Prettier, desktop, Linux, and the default `README.md`, `package.json` and `src/index.js` tree. The help tree explains each group, and the JSON preview validates with an `Untitled project` placeholder when Topic name is blank. Saving still requires a Topic name.

### 4. Generator

- [x] Generate a zip containing `README.md` and `project.json`
- [x] Add the full file tree and both zip layouts
- [x] Add the download prompt and JSON, XML, HTML, PDF exports
- [x] Done when: both layouts extract correctly with networking off

Generate ZIP asks whether to create a project folder or place files in the selected directory, then saves through a native file dialog. The archive includes a README, project and package JSON, planning documents, the requested directory tree, and all four conversation formats when conversations exist. Selected onboarding documents replace the generated PLAN, PROGRESS and AGENTS files. Conversation exports are also available as standalone JSON, XML, HTML and PDF files. Playwright extracted both archive layouts and checked the PDF signature and conversation content without network access.

### 4A. Token storage

- [x] Store a user-supplied AI API token with asynchronous safeStorage and a memory-only fallback for `basic_text`
- [x] Verify the renderer receives only token presence and the storage flow makes no API calls

The planner's AI token settings store one app-wide token. With a supported system secret store, Electron encrypts it in the main process. When secure storage is unavailable, the panel warns that the token will be cleared when Thoughtzip quits. The read response exposes only whether a token is set. Playwright verified both storage modes with networking disabled, including an encrypted save and restart with an isolated GNOME Keyring.

### 4B. Local AI drafts

- [x] Generate a draft through the user's local Ollama from the main process
- [x] Preview the draft and save only after approval
- [x] Verify the flow works with a local model and internet access disabled

The planner's Local AI draft panel lists installed Ollama text models and uses the topic name and idea notes to draft a Markdown project plan. The main process contacts only the loopback Ollama service. The user previews the text and can approve it for saving as a standalone Markdown file. The native save dialog and overwrite confirmation protect existing files.

### 4C. Open in VS Code

- [x] Open the generated folder in VS Code via `execFile` with an argument array
- [x] Verify the core workflow works without VS Code installed

After extracting a generated ZIP, use **Open in VS Code** in the planner toolbar and choose the extracted folder. Thoughtzip passes the chosen folder as a single argument to the installed `code` command. If the command is unavailable, the app shows a message and still saves projects and generates ZIPs.

### 5. Release

- [x] Add the Ready screen and locked feature card
- [x] Package AppImage and .deb
- [x] Done when: a clean Linux environment completes the core flow without Ollama or VS Code

The planner's **Review & export** action opens the Ready screen. It contains the ZIP generator, extraction guidance, optional VS Code launching, conversation exports when available, and the disabled Component Builder Generator card. The installers are available in `release/` for x64 Linux. Both passed a packaged-app check on fresh Debian 12 containers with loopback-only networking and neither optional integration installed. The AppImage used extraction mode because the container has no FUSE.

## Open decisions

- [ ] Component Builder Generator inputs and outputs
- [ ] Purpose of the email account connection
- [ ] Source of assistant conversations
- [ ] Product catalog fields
- [ ] Behaviour of the second Submit button
- [ ] Which features are free

## Log

| Date | Change | Verified by | Next |
| --- | --- | --- | --- |
| 2026-11-30 | Wrote PLAN.md, AGENTS.md and PROGRESS.md | No code yet | Phase 0 setup |
| 2026-11-30 | Initialized Git and pnpm, added the empty Electron/React shell, and built AppImage and .deb packages | `pnpm dev` (X11), `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, and the packaged AppImage window smoke test | Phase 1 project schema |
| 2026-11-30 | Added the versioned Zod schema for planner drafts and project JSON, using the catalog fields and user-supplied conversation text from the plan | `pnpm typecheck`, `pnpm lint`, and `pnpm test` (18 tests) | Topic name form and save |
| 2026-11-30 | Added the Topic name form and native save dialog for a versioned JSON draft | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, and `pnpm build`. Playwright also checked validation, cancellation, failed writes, and the resulting JSON in the packaged AppImage. | Remaining planner fields and reopen |
| 2026-11-30 | Documented planned token storage, local Ollama drafts, and opening generated folders in VS Code | Compared the updated requirements with the repository docs and checked phase and security rules for consistency | Remaining planner fields and reopen |
| 2026-11-30 | Completed the planner fields, text conversation import, and reopening saved project JSON | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, and `pnpm build`. Playwright also verified exact save and reopen, earlier drafts, invalid files, and unsaved changes in the packaged AppImage. | Phase 2 onboarding file pickers |
| 2026-11-30 | Added offline technology presets with editable values for the planner | `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm test:e2e`. Playwright selected presets in every category and verified that a custom plugin and selected values survived save and reopen. | Phase 2 onboarding file pickers |
| 2026-11-30 | Added JavaScript, TypeScript, and PHP stack defaults, with starter tools and dependencies and an optional secondary runtime | `pnpm typecheck`, `pnpm lint`, `pnpm test` (23 tests), and `pnpm test:e2e` (4 tests). Verified that edited lists survive a language switch and PHP's secondary runtime survives save and reopen. | Phase 2 onboarding file pickers |
| 2026-11-30 | Extended automatic stack defaults to all 14 language presets in the planner | `pnpm typecheck`, `pnpm lint`, `pnpm test` (35 tests), and `pnpm test:e2e` (4 tests). The end-to-end test selected all 14 languages. | Phase 2 onboarding file pickers |
| 2026-11-30 | Added native onboarding file pickers and save/reopen support for plans, progress documents and `AGENTS.md` | `pnpm typecheck`, `pnpm lint`, `pnpm test` (36 tests), and `pnpm exec playwright test` (4 tests). Verified file validation, attachment copies, reopen, overwrite confirmation and all three attachment types. `pnpm build` compiled the app but packaging could not download a tool from GitHub because network access was unavailable. | Phase 3 requirements form |
| 2026-11-30 | Added requirements defaults, a help tree and a validated project JSON preview | `pnpm typecheck`, `pnpm lint`, `pnpm test` (39 tests), `pnpm run build:app`, and `pnpm exec playwright test` (4 tests). Verified the blank requirements preview parses with the documented defaults and Topic name placeholder; save/reopen and language presets still pass. | Phase 4 zip generation and exports |
| 2026-11-30 | Added full project ZIP generation and standalone conversation exports in JSON, XML, HTML and PDF | `pnpm typecheck`, `pnpm lint`, `pnpm test` (43 tests), `pnpm run build:app`, and `pnpm exec playwright test` (5 tests). Extracted both ZIP layouts and checked generated files, onboarding replacements and all conversation export formats offline. | Phase 4A token storage |
| 2026-12-05 | Added app-wide AI token settings with encrypted persistence and a session-only fallback | `pnpm typecheck`, `pnpm lint`, `pnpm test` (48 tests), `pnpm run build:app`, and `pnpm exec playwright test` (7 tests with `THOUGHTZIP_E2E_SECRET_STORE=gnome-libsecret`). Verified token presence, restart behavior in both modes, and the settings panel at 360 and 1200 pixels. | Phase 4B local Ollama drafts |
| 2026-12-05 | Added a developer README for local setup, testing, packaging, and navigating the code | Checked README links and commands, ran `pnpm typecheck`, `pnpm lint`, and `pnpm test` (48 tests) | Phase 4B local Ollama drafts |
| 2026-12-05 | Added local Ollama draft generation, preview, and Markdown saving after approval | Passed typechecking, lint, the app build, 54 unit tests, and 8 Playwright tests with `THOUGHTZIP_E2E_OLLAMA_MODEL=qwen3.5:4b` and `THOUGHTZIP_E2E_SECRET_STORE=gnome-libsecret`. The desktop suite ran in a loopback-only network namespace. The five planner tests also passed in a separate namespace without an Ollama server. | Phase 4C Open in VS Code |
| 2026-12-05 | Added a native folder picker and Open in VS Code action | Passed typechecking, lint, the app build, 54 unit tests, and 7 default Playwright tests. Verified that an installed VS Code opened a folder extracted from a generated ZIP, that spaces and punctuation stayed in one argument, and that project saving and ZIP generation worked with the `code` command unavailable. | Phase 5 release |
| 2026-12-05 | Added the Ready screen and disabled feature card, set the project homepage, and built the x64 Linux installers | Passed `pnpm typecheck`, `pnpm lint`, `pnpm test` (54 tests), `pnpm build`, and 8 default Playwright tests. Both packaged apps saved, restarted, reopened, and generated both ZIP layouts on clean Debian 12 without internet, Ollama, or VS Code. | Confirm the maintainer contact before public publishing |
