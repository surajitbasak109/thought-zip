# Thoughtzip: Project Plan

As of 2026-11-30. Working title in the original draft: "Software Builder GUI".

## Overview

A Linux-first desktop app that turns an idea into a planned project folder, delivered as a zip. Version 1 works without an account and includes optional integrations for local AI and VS Code. External AI calls and subscriptions come later.

| In version 1 | Later |
| --- | --- |
| Project planner screen | Email account connection |
| Onboarding with existing plan, progress and agent files | External AI provider calls |
| Requirements page with defaults | Subscriptions |
| Zip generation and extraction guidance | Application Components Builder Generator with AI |
| Conversation export: JSON, XML, HTML, PDF | Other free tools |
| Storage for a user-supplied AI API token | |
| Optional local Ollama drafts and opening generated folders in VS Code | |

## User flow and screens

Save writes the draft to a JSON file. Open project reloads the answers and asks before discarding unsaved edits.

1. **Project planner:** topic name, why the idea came (optional), when it came, how it came, technology stack, product catalog, assistant conversations. "How" covers the problem, the hard and medium solutions found, and the easiest hybrid solution with its implementation strategy.
2. **Onboarding:** three checkboxes (existing plan, progress document, AGENTS.md). A checked box shows a file picker. Save button.
3. **Requirements:** package manager, libraries, framework, plugins, tools, platform, supported OS, directory structure. Blank fields take defaults. Includes a help tree and JSON view.
4. **Ready:** explorer quote, second Submit button, free tools, locked feature card.

Output: a project zip. The user is asked whether to download it.

> Don't just be a visitor, become an explorer. (Surajit Basak)

## Technology stack and architecture

| Layer | Proposed choice | Job |
| --- | --- | --- |
| Desktop shell | Electron 45 (bundles Node 24) | Windows, file dialogs, disk access |
| Language | TypeScript | App code |
| Package manager | pnpm | Installs and scripts |
| Interface | React with Vite | Four screens and forms |
| Validation | Zod | Check forms and project files |
| Local storage | One JSON file per project | Save and reopen work |
| Zip | yazl | Build the archive |
| Exports | JSON built in, fast-xml-parser, HTML template, Electron printToPDF | Conversation files |
| Tests | Vitest, Playwright | Logic and screen flows |
| Packaging | electron-builder | AppImage and .deb for Linux |

- **Interface:** forms only, with no direct disk or token access.
- **Bridge:** a small preload API that passes validated requests.
- **Core:** project model, defaults, generator and exporters in plain TypeScript, testable without a window.

## Data model

```json
{
  "schemaVersion": 1,
  "topicName": "Example project",
  "technology": {
    "stack": {
      "language": "javascript",
      "runtime": "node",
      "packageManager": "pnpm",
      "framework": null,
      "packages": [{ "name": "app", "libs": [], "plugins": [] }],
      "tools": [],
      "platforms": ["desktop"],
      "supportedOs": ["linux"],
      "directoryStructure": [
        { "type": "file", "name": "README.md" },
        { "type": "file", "name": "package.json" },
        {
          "type": "directory",
          "name": "src",
          "children": [{ "type": "file", "name": "index.js" }]
        }
      ]
    }
  }
}
```

A planner draft requires a nonblank topic name and `schemaVersion`. Other answers can be added as planning progresses. Assistant conversations are stored as text supplied by the user.

The technology stack includes built-in presets for languages, runtimes, package managers, frameworks, project package names, libraries, plugins, tools, and platforms. The planner saves the selected or custom values as text. Presets are available offline.

Every language in the picker starts with a runtime, package manager, framework, tools, and dependencies. JavaScript and TypeScript start with Node.js, pnpm, and React, with npm available in the package manager picker. PHP starts with PHP Server, Composer, and Laravel, with pnpm and npm also available. PHP can save a separate optional secondary runtime such as Node.js. Dependencies appear under the project package's Libraries. Switching presets refreshes starter lists that still match the earlier preset and keeps edited lists.

Supported OS values: `windows11`, `linux`, `mac`. Ubuntu falls under `linux`.

Defaults for blank fields: JavaScript on Node; pnpm; no framework, libraries or plugins; ESLint and Prettier; desktop; Linux; the directory tree above.

The Requirements section starts with these defaults and includes a help tree plus a live project JSON preview. When Topic name is empty, the preview uses `Untitled project` so it remains valid; saving still requires the user to enter a Topic name.

## Generated zip

```text
<package-name>/
├── README.md
├── AGENTS.md
├── PLAN.md
├── PROGRESS.md
├── package.json
├── project.json          # all form answers
├── docs/
│   ├── idea.md           # why, when, how
│   └── product-catalog.md
├── conversations/        # JSON, XML, HTML or PDF
└── src/
    └── index.js
```

The ZIP uses a sanitized topic name for its top folder. Files selected during onboarding replace the generated `PLAN.md`, `PROGRESS.md` and `AGENTS.md`. A second layout without the top folder supports "extract into current directory". The save dialog asks where to save the ZIP, and the user chooses the folder layout before saving.

When conversations exist, the ZIP includes JSON, XML, HTML and PDF exports in `conversations/`. Each format can also be exported separately from the planner.

The planner saves selected onboarding documents in a sidecar folder named `<project filename>.files/onboarding/<kind>/<filename>`. The project JSON keeps each selection and filename, while the document contents stay in those separate files. Reopening restores the attachment contents for the planner and saving over an existing project or attachment asks for confirmation.

## Online, offline and security

| Capability | Without internet | With internet |
| --- | --- | --- |
| Fill forms and save | Yes | Yes |
| Create directories and zip, then ask to download | Yes | Yes |
| Connect email account | No | Yes |
| Store an AI API token | Yes | Yes |
| Preview a draft with the user's local Ollama instance | Yes, with Ollama and a local model | Yes, with Ollama and a local model |
| Open a generated folder in VS Code | Yes, with VS Code installed | Yes, with VS Code installed |
| Call external AI providers | No | Later |
| Locked feature | No | Subscribers only |

- Run the interface sandboxed, with context isolation on and Node integration off.
- Encrypt tokens with Electron's asynchronous safeStorage API.
- On Linux without a secret store, stored items are effectively unprotected. Detect this, warn the user, and keep the token for the session only.
- Keep stored token values in the main process. The renderer receives only whether a token exists. Keep tokens out of logs, project files, exports and zips.
- Reject absolute paths and `..` in zip entries and generated paths relative to the output directory. An absolute destination the user selects in a native file dialog is valid.
- Confirm before overwriting existing user files.
- Contact only the user's own Ollama instance at `http://localhost:11434` from the main process. The user installs Ollama and on-device models separately. Preview the draft and save it only after the user approves.
- Open the generated folder in the user's installed VS Code via `execFile` with an argument array.

The locked feature is a disabled card with a "Connect your account" prompt in version 1. When built, a server must check the subscription.

## Build phases

The original core scope is estimated at roughly nine weeks of near full-time work. Phases 4A–4C are pending estimates.

| Phase | Weeks | Work | Done when |
| --- | --- | --- | --- |
| 0. Setup | 1 | Electron, TypeScript, React, pnpm, tests | An empty window opens from a packaged Linux build |
| 1. Planner | 2 | Project model, planner form, save and reopen | A saved project reopens with every answer intact |
| 2. Onboarding | 1 | Three checkboxes, file pickers, Save | Selected files are validated and attached |
| 3. Requirements | 2 | Form, defaults, help tree, JSON view | A blank form produces valid default JSON |
| 4. Generator | 2 | Zip layouts, download prompt, four export formats | Both layouts extract correctly with networking off |
| 4A. Token storage | Not estimated | Store a user-supplied AI API token without making API calls | A supported secret store persists the token, `basic_text` keeps it in memory, and the renderer can check only whether one exists |
| 4B. Local AI drafts | Not estimated | Preview drafts from the user's local Ollama and save only after approval | A draft can be previewed and approved with internet access disabled and a local model installed |
| 4C. Open in VS Code | Not estimated | Open the generated folder in the user's installed VS Code | The chosen generated folder opens in VS Code and the core workflow works without the editor |
| 5. Release | 1 | Ready screen, locked card, AppImage and .deb | A clean Linux machine completes the core flow without Ollama or VS Code |
| 6. Later | Not estimated | Accounts, external AI calls, subscriptions, component generator | Scoped after version 1 feedback |

## Open decisions

| Question | Working assumption |
| --- | --- |
| What does the Component Builder Generator take in and produce? | Placeholder only in version 1 |
| What is the email account used for? | Deferred to phase 6 |
| Where do assistant conversations come from? | User pastes them or imports UTF-8 text and Markdown files |
| What fields does the product catalog need? | Name, description, features, status |
| What does the second Submit button do? | Generates the zip |
| Is the app free apart from the locked feature? | Yes |

## Risks

| Risk | Response |
| --- | --- |
| Scope grows into AI features before the core works | Verify the offline generator before starting the optional integrations. Defer external AI calls to Phase 6. |
| PDF exports break on long conversations | Test with a long sample in phase 4 |
| Generated files overwrite a user's work on extraction | Default to the package-named folder and warn about the other layout |
| Electron versions age out quickly | Plan regular upgrades; the synchronous safeStorage calls are due for removal in Electron 46 |
