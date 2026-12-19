---
doc_radar:
  sentinels:
    - file: changelog/workspace/review/live-change-review.added
      contains: ['live Changes queue']
---

# Changelog

`changelog/` records shipped work as one small fragment per change, grouped by area so parallel work does not collide on a single changelog file.

Each fragment uses a descriptive kebab-case filename with an `.added`, `.changed`, `.fixed`, or `.performance` suffix. Older fragments keep a two-digit numeric prefix from their original IDs, which can recur across categories.

| Folder                                    | Covers                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| [`workspace/`](workspace/README.md)       | Explorer, file and content search, review queue, checkpoints, notes, Ideas, and The Creature |
| [`editor/`](editor/README.md)             | Rendering, autosave, live updates, Markdown, previews, and memory/worker performance         |
| [`platform/`](platform/README.md)         | Launchers, window shortcuts, startup/shutdown lifecycle, recovery, and encrypted local state |
| [`integrations/`](integrations/README.md) | Language servers, syntax grammars, and HowMany analysis                                      |
| [`development/`](development/README.md)   | Vite+ toolchain and load-testing/IPC delta work                                              |

## Validate documentation

Run from the repository root to verify `doc_radar` assertions across the changelog and READMEs:

```sh
pnpm run test:docs
```
