---
doc_radar:
  sentinels:
    - file: src-tauri/src/host/workspace/windows.rs
      contains: ['on_navigation', 'NewWindowResponse::Deny', 'on_download']
    - file: app/renderer/shell/workspace/main.js
      contains: ['createNavigator', 'createLanguageFeatures', 'saveViewState', 'editorReadOnly', 'diff-gutter-${kind}']
    - file: app/renderer/explorer/tree/navigator.js
      contains: ['ROW_HEIGHT', 'buildNavigationTree', 'navigator-root']
    - file: app/renderer/editor/highlighting/syntax.ts
      contains: ['configureSyntax', 'parseDocument']
    - file: app/renderer/shell/layout/icons.ts
      contains: ['material-icon-theme', 'projectIcon']
    - file: app/backend/tools/languages/language.mjs
      contains: ['LanguageRuntime', 'textDocument/didOpen']
    - file: app/backend/tools/languages/servers.ts
      contains: ['basedpyright', 'rust-analyzer', 'ElixirLS', 'gopls', 'SourceKit-LSP', 'typescript-language-server']
---

<p align="center">
  <img src="branding/public/img/diffpane.png" width="128" height="128" alt="Diffpane logo">
</p>

<h1 align="center">Diffpane</h1>

Diffpane is a quiet, live desktop file browser and editor for reading and reviewing code while an agent works on it. It is designed around two goals:

- **Follow live edits without getting in the way**: Files, Git status, and diffs update in place as your agent writes to disk, while your own edits save automatically without clobbering incoming changes or forcing you to reopen tabs.
- **Purpose-built for review, not another full IDE**: An agent's chat window rarely gives you a good way to browse a repository, and opening a second IDE just to read code burns memory, screen space, and another subscription. Diffpane is a focused macOS window for browsing, reviewing, taking notes, and making quick edits.

Run your agent as usual, then run `dp` in your project folder. Git changes sit beside the line numbers, review queues track what you have checked, and everything local stays encrypted on your Mac.

| Folder                              | Contents                                                                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`app/`](app/README.md)             | Workspace service (`backend/`), WebKit UI (`renderer/`), typed IPC contracts (`shared/`), build/packaging scripts (`tooling/`), and automated tests (`tests/`) |
| [`src-tauri/`](src-tauri/README.md) | Rust Tauri 2 desktop host: native windows, menus, macOS Keychain, Trash, loopback media streaming, and isolated terminal WebView                               |
| [`branding/`](branding/README.md)   | Master 1024×1024 icon artwork and generated macOS/browser icon assets                                                                                          |
| [`changelog/`](changelog/README.md) | Shipped feature and fix fragments organized by area                                                                                                            |
| [`legal/`](legal/README.md)         | Third-party license texts and [`NOTICE`](legal/NOTICE) bundled into the macOS app                                                                              |

## Overview

Diffpane pairs a thin Rust Tauri 2 host with a single Node.js workspace service over private standard I/O. The host owns native macOS windows, menus, Keychain access, and a loopback media server; the workspace service owns Git snapshots, file watching, encrypted local storage, language servers, and workers.

```text
Tauri 2 Host (src-tauri — WebKit windows, Keychain, Trash, axum loopback media)
  ├── Workspace WebView (app/renderer — Monaco, CodeMirror, explorer, review UI)
  ├── Terminal WebView  (isolated child WebView — xterm.js + node-pty)
  └── Node.js Workspace Service (app/backend — private stdio RPC)
        ├── Session Worker   (@parcel/watcher, Git status/blobs, bounded doc cache)
        ├── Diff Worker      (lazy isolate, releases after 30s idle)
        ├── Language Runtime (on-demand LSPs + HowMany analysis)
        ├── Local State      (SQLite WAL + Zstd + AES-256-GCM, Keychain-wrapped)
        └── The Creature     (optional streaming Claude Haiku + local agent threads)
```

Each workspace window starts a session worker that watches the working tree with `@parcel/watcher` (falling back to quiet polling only if native watching fails) and reads Git status with `--porcelain=v2 --no-optional-locks`. File contents load on demand into a bounded cache (24 entries / 16 MiB, plus an 8 MiB immutable Git blob cache), and heavy diffs run in a separate lazy worker so pathological changes never stall navigation or saves.

## Highlights

### Browsing, editing & review

- **Live explorer, editor & previews** — Virtualized folder tree with Material icons, lazy-loaded Git-ignored directories, file/folder rename and Trash with undo/redo, and a Monaco editor that auto-saves through a serialized queue while preserving scroll and cursor state across external writes. Markdown and HTML files open in **Preview** (choose **Source** to edit): Markdown renders sanitized HTML, GFM tables, and zoomable Mermaid diagrams, and HTML previews run page scripts in a sandbox and refresh when the page or its non-hidden, non-Git-ignored local imports change. Also previews PDFs, audio, video, hex views, and image comparisons (**Wipe**, **2× Loupe**, color palettes, and **Pixel diff** up to 4 MiB).
- **Changes queue & checkpoints (`⌘⇧G`)** — Tracks **Modified** and **Added** files as a review queue with collapsed unchanged context, function-scoped comparison tints, **Mark reviewed & next**, and **Replay change** (Shiki Magic Move animation between working tree and baseline). **Capture checkpoint** snapshots your current working tree in memory—including edits committed mid-review—without touching your Git index or history.
- **Git views & project search (`⌘P`, `⌘⇧F`)** — Click the branch in the title bar for **Today** (live working tree plus today's commits, with **Compare day**) and **History** (branches, merges, and hunk maps). Press `⌘P` for the worker-backed file picker or `⌘⇧F` to search across the project or only **Changed files**.
- **Review notes (`⌘⇧J`) & Billy tools** — Attach persistent notes to lines, selections (including on the HEAD side), whole files, or the project; if lines move, Diffpane relocates them and exports open notes with excerpts via **Copy handoff** for any agent chat. On Billy checkouts, **Follow** narrows review to an Igor lane with retained check logs, and **Review tools** surface contracts, doc claims, sibling function comparisons, and Replay `run.json` diffs (**What Billy Saw**).

### Ideas, terminal & The Creature

- **Ideas (`⌘⇧I`)** — A searchable, autosaving Markdown notebook built on CodeMirror 6, dockable beside code and shared across windows on the same Git worktree. Drop files onto an idea or link selections, and pass an idea straight to The Creature.
- **Docked terminal** — Opens an interactive shell (`node-pty` + `xterm.js`) in a separate child WebView after explicit confirmation, with multi-line paste confirmation and hide/stop controls.
- **The Creature** — An optional in-workspace assistant powered by Claude Haiku (`claude-haiku-5-5`) using your own workspace-scoped Anthropic API key. In **Ask** mode it inspects bounded file ranges, ideas, and Gist search results; ask for a change and it shifts to **Edit** mode to stage reviewable multi-file proposals you can inspect and apply or discard. It also discovers local agent threads from Codex, Claude Code, Antigravity, and Cursor.

### Language tools, analysis & appearance

- **On-demand language servers** — Discovers installed servers without launching them upfront, picks the nearest project manifest, and starts them only for open files: `basedpyright`, `rust-analyzer`, `ElixirLS`, `gopls`, `SourceKit-LSP`, and `typescript-language-server`.
- **HowMany** — Runs code, comment, documentation, and structural breakdowns in the background after initial paint, with an explorer summary, per-file header, separate diagnostic markers, and JSON export.
- **Appearance & shortcuts (`⌘,`)** — Shared OKLCH light/dark palette, diff layout options, Monaspace typography (plus Wingdings if installed), resizable remembered panes, reduced-motion support, and customizable keyboard shortcuts.

## Getting Started

Diffpane runs on Apple Silicon Macs with macOS Ventura 13.0 or later.

- **Install with Box**: Run `box unpack diffpane-app` and open `/Applications/Diffpane.app`. Use `box update diffpane-app` to update the desktop app. If an older Box client reports `diffpane` 1.1.1 as current, it is checking the historical CLI package—run `box self-update` first.
- **Launch from the terminal**: Run `dp` inside any folder (or `dp ~/Projects/your-project`), or open Diffpane from Finder or the Dock to pick a recent or new folder/file. Git history, changes, and review controls appear when the folder belongs to a Git working tree; browsing, search, and editing also work without Git installed.

## Build & Develop Locally

Requires the Node.js version in [`.node-version`](.node-version) (`26.10.0`), the `pnpm` version pinned in [`package.json`](package.json), the Rust toolchain in [`rust-toolchain.toml`](rust-toolchain.toml), and Xcode command-line tools.

```sh
pnpm install --frozen-lockfile
pnpm run install:app   # builds and installs Diffpane.app to ~/Applications and dp/diffpane to ~/.local/bin
```

Common development commands (also available as `make <target>` via [`Makefile`](Makefile)):

```sh
pnpm run dev .         # open this repo in Diffpane from source
pnpm test              # run the Vite+ test suite
pnpm run build         # bundle the renderer
pnpm run test:docs     # verify doc_radar source assertions across all READMEs
pnpm run verify        # check formatting, lint, types, tests, bundle, and Rust tests
```

Choose **View → Open Diagnostics Folder** to inspect local timings and failures; see the [desktop diagnostics guide](app/backend/runtime/diagnostics/README.md) for the record format and profiling tools, and the [macOS distribution guide](app/tooling/distribution/README.md) for signing and Box releases.

## Security & Trust Model

- **Locked-down WebKit windows**: Workspace views allow navigation only to the app origin or `blob:` URLs, deny new windows, downloads, and web permissions, and isolate the docked terminal in its own child WebView with explicit shell-start and multi-line paste prompts.
- **Capability-scoped media streaming**: Working images, audio, and video stream from a loopback `axum` server using unguessable per-workspace tokens. Requests read regular file descriptors with byte-range support, reject external symlinks and paths outside the repository, and are revoked when the window closes.
- **Encrypted local state**: Ideas, review notes, recent paths, shortcuts, and layout/appearance settings live in `state/local.sqlite` (WAL mode, Zstandard-compressed, AES-256-GCM encrypted, HMAC-keyed indexes) with the data key wrapped by macOS Keychain. Claude API keys use a separate Keychain-backed key.
- **Explicit external boundary**: Everything except The Creature runs locally. When you use The Creature, only your prompts, attached context, and tool-requested file or idea excerpts are sent to Anthropic under your own API key; chat history and review checkpoints stay in memory.

## Ideas & Prior Art

Diffpane stands on great open-source editor, language, and desktop tooling:

- **Desktop & IPC**: [Tauri 2](https://v2.tauri.app/) for native macOS WebKit windows, Keychain, Trash, and `axum` loopback streaming, paired with a single Node.js workspace service (`node:sqlite`, `@parcel/watcher`, `node-pty`) sharing typed TypeScript contracts across stdio.
- **Editing, syntax & diffs**: [Monaco Editor](https://microsoft.github.io/monaco-editor/) for code editing and diffs, [CodeMirror 6](https://codemirror.net/) for the Ideas Markdown notebook, [Shiki](https://shiki.style/) (`@shikijs/monaco`, Oniguruma, and `@shikijs/magic-move` for Replay change), [Starry Night](https://github.com/wooorm/starry-night) / GitHub Linguist grammars, `diff`, and the Language Server Protocol (`basedpyright`, `rust-analyzer`, `ElixirLS`, `gopls`, `SourceKit-LSP`, `typescript-language-server`).
- **Media, visuals & terminal**: [Material Icon Theme](https://github.com/material-extensions/material-icon-theme), OKLCH color tokens, GitHub's [Monaspace](https://monaspace.githubnext.com/) fonts, `pixelmatch` and `colorthief` for image diffs and palettes, `wavesurfer.js` with WASM Opus/Ogg Vorbis decoders, `marked` + `DOMPurify` + `mermaid` for Markdown reading, `xterm.js` for the docked shell, `number-flow`, `roughjs`, `d3-hierarchy`/`d3-shape`, and `canvas-confetti`.
- **Billy ecosystem & build tooling**: HowMany for workspace code analysis, Gist for candidate search, Igor and Replay integrations on Billy checkouts, [Vite+](https://viteplus.dev/) (`vp` / `oxlint`) for bundling and checks, and Box for Apple Silicon distribution.

See [`legal/NOTICE`](legal/NOTICE) and [`legal/README.md`](legal/README.md) for bundled third-party licenses and attributions.
