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

# diffpane

Diffpane is a desktop file browser and editor for reading code while an agent works on it.

An agent's chat window doesn't always give you a way to browse the project. Opening another IDE just to read files adds another app, more memory use, and sometimes another subscription. This is a separate window for that part of the work.

Run your agent as usual, then open Diffpane and choose your working tree. If you installed the shell launcher, run `dp` in your project folder. The file explorer shows the project, and the editor shows the full file. Files update when the agent saves changes, so you can follow along without reopening them.

Markdown and HTML files open in **Preview**. Choose **Source** to edit. HTML previews run page scripts in a sandbox and refresh when the page or its local imports change. Open the folder containing all the assets so relative links can reach them. Hidden paths and Git-ignored files are excluded from local imports.

Git changes are marked beside the line numbers. You can compare files against HEAD. Edit files yourself; edits save automatically.

Click the branch name in the title bar to open **Git**. **Today** shows the live working tree and commits reachable from HEAD dated today in your local time. Choose **Compare day** to see the net committed changes, or compare the working tree against HEAD or the index. **History** shows branches and merge relationships. Select a commit, choose a parent for a merge, and open a file to inspect its line counts and jump between hunks on the Change map.

The **Changes** button shows how many files still need review. Its digits roll as the count changes and follow your system’s reduced-motion preference. Open **Changes** with ⌘⇧G to see the review queue and its progress. Choose **Modified** for changes to existing files or **Added** for new files, including untracked files. Select a file to jump to its first change. Long stretches of unchanged code are collapsed, and you can move between edits or choose **Full file** to restore context.

Use **Mark reviewed & next** to advance to the next unreviewed file in the current filter. Reviewed files stay in the list with a checkmark. Choose **Undo review** or edit a file to clear its checkmark. Progress lasts for the window session.

Marking the last pending file reviewed sends two small fans of paper and sparkles from the **Changes** progress bar. Resolving the last open review note or checking off the last task in an **Idea** plays a smaller burst at the control. Diffpane follows your system’s reduced-motion setting.

In a text **Diff** or **Changes** review, select a change and click the triangular **Replay change** button beside the navigation arrows. Switch between **Working file** and **Git HEAD** or **Checkpoint** to watch the code change. Replay follows your system’s reduced-motion preference.

Choose **Capture checkpoint** in Changes before starting an agent pass or making your own edits. The queue compares tracked files and untracked files covered by Git status against that checkpoint, including edits that get committed during the review. Existing staged, unstaged, and untracked edits are part of the starting point. Use **Compare against** to switch between Git HEAD and the checkpoint. Each keeps its own review progress. **Replace checkpoint** starts a fresh review from the current working tree. A checkpoint lasts until you close the window and leaves your Git index and history untouched.

On a Billy checkout, use **Follow** in Changes to narrow review to an Igor lane. Shared and unrecorded paths stay identifiable in **All changes**. Choose a lane to see its saved checks, then expand a failed check’s retained log.

Open **Review tools** beside a changed file. When Diffpane recognizes a contract or playbook, it offers **Contract** or **What Billy Saw** directly. Use **Doc claims** to jump to declarations about the file. Select a source line or diff hunk and choose **Compare sibling functions** from **File actions** to compare nearby implementations. **What Billy Saw** opens two local Replay `run.json` manifests for comparison.

Open **Search** with ⌘⇧F to find text across the project. Choose **Changed files** to search the working contents of files Git reports as changed, including new files. Results refresh as files change. Use ↑ and ↓ to move through matching lines, then press Enter to jump to the selected text. Selecting text in the editor first fills in the query.

Open **Notes** from the title bar or press ⌘⇧J by default. Right-click in the editor and choose **Add review note** to capture the current line or selection, including on the HEAD side of a comparison. Use the file header’s note button for a whole file, or choose **Make project note** for feedback without a file. Notes stay on this Mac across restarts. Select a note’s location to return to the captured lines. If they moved, Diffpane looks for a unique match and tells you when the original lines can’t be located. Choose **Copy handoff** to paste your open notes, file references, and captured excerpts into any agent chat.

Open **Ideas** with ⌘⇧I to see a searchable project notebook. Markdown formats as you type, and lists continue when you press Enter. Use **Format text** to apply common styles, or ⌘-click a link in the note to open it. Choose **Dock beside code** to keep an idea visible while you work. Drop a project file onto an idea or choose **Link current file or selection** to attach code. Choose **Give to the Creature** to attach the idea to your next message. Ideas autosave locally and are shared by windows on the same Git worktree.

Drag the dividers to resize Ideas, File Explorer, code, and the Creature or Review Notes. With a divider focused, use the arrow keys to resize. Double-click a divider to reset its size. Diffpane remembers your layout.

Ideas, review notes, recent paths, keyboard shortcuts, and appearance and layout settings are saved locally in an encrypted database. On macOS, Keychain protects the encryption key. Existing settings and notes are imported automatically on upgrade.

It also includes a file picker, language tools, line counts, and previews for images, audio, video, and PDFs.
Image previews show dominant-color swatches beside the dimensions. Open an image with **Diff** to compare both palettes, or choose **Wipe** to reveal each version with a draggable divider. Turn on **2× Loupe** in Wipe and move over the image to inspect matching details at twice the scale. Choose **Pixel diff** to highlight and count changed pixels in matching PNG, JPEG, BMP, or ICO images up to 4 MiB each.

## The Creature

The Creature lives in your code and helps you figure things out. Open **The Creature** and select **Creature settings**. Paste a workspace-scoped Claude API key and save it. Diffpane verifies the key before saving it and uses macOS Keychain-backed encryption for the local copy. You can remove the key from the same settings. [Create a Claude API key](https://platform.claude.com/settings/keys)

Use **Ask** to search the project, talk through code, or find and read ideas. The composer shows the open file and the selected or visible lines the Creature can read. Click the file chip to remove that context from your message. Expand an activity row to see what the Creature inspected, or follow a file reference to jump to the relevant lines.

Ask the Creature to make a change and it switches to **Edit** mode in the same turn. In **Edit** mode, it can make related edits across files, create text files in existing project folders, or draft an idea. Expand each file in the proposal to inspect its changes, then apply or discard the set. If a source changed while the Creature was working, request a fresh proposal.

Diffpane calls Claude Haiku directly. Your prompts, context references, and the file or idea excerpts Claude requests go to Anthropic and use your API workspace. Chat history lasts for the window session.

## Install with Box on Apple Silicon

Diffpane supports macOS Ventura 13.0 or later.

Run `box unpack diffpane-app` and open `/Applications/Diffpane.app`. Use `box update diffpane-app` to update the desktop app.
If an older Box client reports that `diffpane` 1.1.1 is current, it is checking the historical CLI package.
Run `box self-update` to get the latest Box runtime.

## Build from source

Use the Node.js version in `.node-version` and the pnpm version pinned in `package.json`. Building the macOS app also requires Rustup for the toolchain in `rust-toolchain.toml` and the Xcode command-line tools.

```sh
pnpm install --frozen-lockfile
pnpm run install:app
```

Then, from any project folder:

```sh
dp
```

The app goes in `~/Applications`. The `dp` and `diffpane` commands go in `~/.local/bin`, which needs to be on your PATH. Use `dp ~/Projects/your-project` to open another folder.

The terminal command opens the current directory. Opening Diffpane from Finder or the Dock shows the welcome screen. Choose Open Folder or Open File to browse any folder, or reopen a recent file or folder. Git history, changes, and review controls appear only when the folder belongs to a Git working tree; browsing, search, and editing also work without Git installed.

Open **Terminal** from the title bar and choose **Start shell**. After you confirm, an interactive shell opens in the folder shown in the prompt and runs with your user account’s permissions. **Hide** keeps the shell running. **Stop shell** or closing the workspace ends the terminal session. Diffpane asks before pasting multiple lines.

Open **Settings → Appearance** from the title-bar gear or press ⌘, to choose the theme, text diff layout, and editor typography. The five **Monaspace** faces adjust neighboring letter shapes while keeping code aligned to the monospace grid. **Wingdings** displays code as symbols when the system font is installed. Changes apply immediately and are saved for future windows.

Open **Settings → Keyboard shortcuts** from the title-bar gear or the Diffpane menu to see the current and default bindings. Select a binding to change it, or restore the defaults at any time. By default, ⌘N opens a new window, ⌘O opens the folder picker, and ⌘P finds files in the project.

## Development

```sh
pnpm run dev .   # open this repo from source
pnpm test        # run tests
pnpm run build   # build the renderer
pnpm run verify  # check formatting, lint, types, tests, and build
```

Run `make <target>` from the repository root to use the Make targets.

Choose **View → Open Diagnostics Folder** to inspect local operation timings and failures. The [desktop diagnostics guide](app/backend/runtime/diagnostics/README.md) describes the record format, retention, and profiling tools.

## Repository layout

- [Application](app/README.md) indexes the workspace service, renderer, shared contracts, tooling, and tests.
- [Desktop host](src-tauri/README.md) contains the Tauri application and native integrations.
- [Branding](branding/README.md) contains the icon source and generated assets for the desktop app and renderer.
- [Changelog](changelog/README.md) records shipped changes by feature.
- [Legal](legal/README.md) holds the third-party notices included in the macOS bundle.

Source directories contain at most five files, including the README. Keep code in leaf directories and use lowercase kebab-case for authored file and folder names. Standard entry points and metadata keep their tool-required names, including `README.md`, `Makefile`, and `vite.config.ts`. The file limit applies to the checked-in tree. Git metadata, installed dependencies, and generated build outputs are outside that tree.
