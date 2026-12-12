---
doc_radar:
  sentinels:
    - file: changelog/platform/desktop-entry/terminal-shortcut.added
      contains: ['current Git project']
---

# Desktop entry

These fragments record how users recognize and open Diffpane from a terminal, the system or the File menu.

- [Desktop review feed](01-desktop-review-feed.added). Introduce the terminal launcher and working-tree viewer.
- [Application artwork](06-app-artwork.added). Build the desktop icon and browser favicons reproducibly.
- [Terminal shortcut](terminal-shortcut.added). Open the current project with `dp`.
- [Window shortcuts](window-shortcuts.changed). Assign the standard new-window and folder-picker bindings.
- [Ordinary folders](ordinary-folders.fixed). Browse and edit folders without Git, showing Git controls only for repositories.
- [Box updates](box-replacement.fixed). Point the historical package name to the native app.
