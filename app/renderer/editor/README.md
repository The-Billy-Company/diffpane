---
doc_radar:
  sentinels:
    - file: app/renderer/editor/updates/autosave.ts
      contains: ['class Autosave']
---

# Editor

The workspace connects Monaco and the reading views to content and events from the workspace session.

- [Updates](updates/README.md) — Save queuing and live path notifications.
- [Highlighting](highlighting/README.md) — Grammar loading, file associations, and editor themes.
- [Languages](languages/README.md) — Language server features exposed through Monaco.
- [Documents](documents/README.md) — Native media, bounded text, and hexadecimal previews.
- [HTML](html/html-preview.ts) — Updates static text and styles in place. For scripts, imports, and structural edits, the current page stays visible while the [sandboxed frame](html/frame.html) loads and restores the scroll position.
- [Markdown](markdown/README.md) — Markdown reading view, project links, and diagrams.
