# Thoughtzip: Project Plan

As of 2026-11-30. Working title in the original draft: "Software Builder GUI".

## Overview

A Linux-first desktop app that turns an idea into a planned project folder, delivered as a zip. Version 1 works without any account. AI and subscription features come later.

| In version 1 | Later |
| --- | --- |
| Project planner screen | Email account connection |
| Onboarding with existing plan, progress and agent files | AI provider API tokens |
| Requirements page with defaults | Subscriptions |
| Zip generation and extraction guidance | Application Components Builder Generator with AI |
| Conversation export: JSON, XML, HTML, PDF | Other free tools |

## User flow and screens

A Save action keeps work on disk along the way.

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

Supported OS values: `windows11`, `linux`, `mac`. Ubuntu falls under `linux`.

Defaults for blank fields: JavaScript on Node; pnpm; no framework, libraries or plugins; ESLint and Prettier; desktop; Linux; the directory tree above.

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

Files selected during onboarding replace the generated versions. A second layout without the top folder supports "extract into current directory".

## Online, offline and security

| Capability | Offline | Online |
| --- | --- | --- |
| Fill forms and save | Yes | Yes |
| Create directories and zip, then ask to download | Yes | Yes |
| Connect email account | No | Yes |
| Connect AI API token | No | Yes |
| Locked feature | No | Subscribers only |

- Run the interface sandboxed, with context isolation on and Node integration off.
- Encrypt tokens with Electron's asynchronous safeStorage API.
- On Linux without a secret store, stored items are effectively unprotected. Detect this, warn the user, and keep the token for the session only.
- Never write tokens into project files, exports or the zip.
- Reject file names containing `..` or absolute paths when building the zip.

The locked feature is a disabled card with a "Connect your account" prompt in version 1. When built, a server must check the subscription.

## Build phases

About 9 weeks for one developer: a rough estimate assuming near full-time work.

| Phase | Weeks | Work | Done when |
| --- | --- | --- | --- |
| 0. Setup | 1 | Electron, TypeScript, React, pnpm, tests | An empty window opens from a packaged Linux build |
| 1. Planner | 2 | Project model, planner form, save and reopen | A saved project reopens with every answer intact |
| 2. Onboarding | 1 | Three checkboxes, file pickers, Save | Selected files are validated and attached |
| 3. Requirements | 2 | Form, defaults, help tree, JSON view | A blank form produces valid default JSON |
| 4. Generator | 2 | Zip layouts, download prompt, four export formats | Both layouts extract correctly with networking off |
| 5. Release | 1 | Ready screen, locked card, AppImage and .deb | A clean Linux machine completes the whole flow |
| 6. Later | Not estimated | Accounts, AI tokens, subscriptions, component generator | Scoped after version 1 feedback |

## Open decisions

| Question | Working assumption |
| --- | --- |
| What does the Component Builder Generator take in and produce? | Placeholder only in version 1 |
| What is the email account used for? | Deferred to phase 6 |
| Where do assistant conversations come from? | User imports or pastes them |
| What fields does the product catalog need? | Name, description, features, status |
| What does the second Submit button do? | Generates the zip |
| Is the app free apart from the locked feature? | Yes |

## Risks

| Risk | Response |
| --- | --- |
| Scope grows into AI features before the core works | Ship phases 0 to 5 first |
| PDF exports break on long conversations | Test with a long sample in phase 4 |
| Generated files overwrite a user's work on extraction | Default to the package-named folder and warn about the other layout |
| Electron versions age out quickly | Plan regular upgrades; the synchronous safeStorage calls are due for removal in Electron 46 |
