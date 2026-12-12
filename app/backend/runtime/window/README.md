---
doc_radar:
  sentinels:
    - file: app/backend/runtime/window/main.mjs
      contains: ['routeRenderer', 'before-quit', 'finishFlush']
    - file: app/desktop/host/desktop.ts
      contains: ['window.close-requested', 'routeRenderer']
---

# Window sessions

[`main.mjs`](main.mjs) owns the workspace session, worker lifecycle, renderer requests, and pending-save coordination. [`workspace-windows.ts`](workspace-windows.ts) manages saved workspace targets and navigation between windows. The Tauri host owns native window creation, menus, dialogs, and quit requests.

HTML previews use a separate loopback URL for each open document. Only the fixed frame loads as HTML. The renderer passes the document text to that frame over a private message channel. [Preview assets](preview-assets.ts) tracks requested files, including nested imports, and matches them against the workspace watcher. Leaving the preview revokes the URL.

Use `pnpm run dev .` from the repository root to open this working tree in Diffpane. Run `pnpm test app/tests/runtime/session` for the repository worker and workspace navigation contracts.
