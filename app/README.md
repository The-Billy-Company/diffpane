---
doc_radar:
  sentinels:
    - file: app/tsconfig.json
      contains: ['"checkJs": true']
---

# Application

`app/` holds everything in Diffpane written in TypeScript and JavaScript: the Node.js workspace service, the WebKit UI, the typed contracts between them, the build tooling, and the test suite. The native macOS shell that hosts these WebViews and spawns the backend lives in [`src-tauri/`](../src-tauri/README.md).

Two HTML entry points sit at the root alongside [`tsconfig.json`](tsconfig.json), which enforces strict TypeScript and checked JavaScript (`"checkJs": true`) across the whole tree:

- [`index.html`](index.html) — Workspace WebView shell, loading the main UI under a strict Content Security Policy.
- [`terminal.html`](terminal.html) — Isolated child WebView for the docked shell, with its own locked-down CSP and multi-line paste confirmation dialog.

| Folder                            | Contents                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`backend/`](backend/README.md)   | Single Node.js workspace service: Git snapshots, file watching, session and diff workers, encrypted SQLite state, LSPs, HowMany, and The Creature |
| [`renderer/`](renderer/README.md) | WebKit workspace UI: virtualized explorer, Monaco editor, CodeMirror Ideas notebook, Markdown/media previews, review queue, and docked terminal   |
| [`shared/`](shared/README.md)     | Typed IPC contracts, runtime boundary validators, OKLCH appearance tokens, and pure operations shared by backend, renderer, and tests             |
| [`tooling/`](tooling/README.md)   | Dev launchers, macOS packaging and signing, icon generation, syntax grammar catalog, lint profiles, and copyright checks                          |
| [`tests/`](tests/README.md)       | Vite+ test suites covering interface, runtime, and tooling boundaries                                                                             |

## Common commands

Run from the repository root:

```sh
pnpm run dev .       # open this repository in Diffpane from source
pnpm test            # run the Vite+ test suite
pnpm run verify      # check formatting, lint, types, tests, bundle, and Rust tests
```
