---
doc_radar:
  sentinels:
    - file: app/tooling/distribution/backend.ts
      contains: ['legal/NOTICE', 'legal/GPL-3.0']
---

# Third-Party Notices

`legal/` holds the checked-in license texts and upstream attributions that ship inside the macOS app bundle (staged by [`app/tooling/distribution/backend.ts`](../app/tooling/distribution/backend.ts)).

| Path                 | Contents                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`NOTICE`](NOTICE)   | Combined attributions and license texts for bundled upstream assets (file icons, fonts, and libraries)         |
| [`GPL-3.0`](GPL-3.0) | GNU General Public License v3 text referenced by the `golangci-lint` file icon notice                          |
| [`ogg/`](ogg/)       | MIT notice (`ogg/NOTICE`) plus `LICENSE.libvorbis` and `LICENSE.libogg` for the WASM Ogg Vorbis audio fallback |

Rust crate and JavaScript package notices are collected at packaging time by [`app/tooling/distribution/licenses/collect.ts`](../app/tooling/distribution/licenses/collect.ts). Pinned Cedar and Zoning grammar snapshots carry their original legal files in the [grammar snapshot tree](../app/tooling/grammars/snapshots/README.md).
