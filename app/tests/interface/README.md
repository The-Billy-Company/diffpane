---
doc_radar:
  sentinels:
    - file: app/tests/interface/explorer/navigator.test.mjs
      contains: ['naturally sorted folders']
---

# Interface tests

These suites exercise the workspace behaviors users encounter while reading, finding and reviewing files. Several tests pair renderer logic with temporary Git repositories to exercise the complete behavior.

- [Editor](editor/README.md). Paint scheduling, autosave, live updates and Markdown links.
- [Explorer](explorer/README.md). Tree projection, incremental reconciliation and file picking.
- [Ideas](ideas/README.md). Notebook Markdown serialization.
- [Review](review/README.md). Line decorations, function context, checkpoints and notes.
- [Search](search/README.md). Project text queries and file search filters.

Run `pnpm test app/tests/interface` from the repository root.

After building the renderer, run `node app/tests/interface/desktop/optional-git.integration.ts` for the WebKit smoke test that opens a plain folder and a standalone file, edits and searches their contents, and checks that Git controls stay hidden.

Run `node app/tests/interface/desktop/html-preview.integration.ts` after the build to check wheel scrolling, scroll restoration, rapid writes and slow imports in WebKit. The test uses the workspace service and file watcher, with Playwright serving the native HTTP responses.
