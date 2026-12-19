---
doc_radar:
  sentinels:
    - file: app/tooling/icons/build-icons.ts
      contains: ['branding/desktop', 'branding/public/img', 'apple-touch-icon.png', 'favicons']
---

# Branding & Icons

`branding/` holds Diffpane's single master icon artwork and every macOS and browser icon derived from it. Update the 1024 × 1024 master and regenerate rather than editing output assets by hand.

| Folder                                         | Contents                                                                                       |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [`desktop/`](desktop/README.md)                | Master 1024 × 1024 artwork (`diffpane.png`) and the generated macOS app icon (`diffpane.icns`) |
| [`public/img/`](public/img/)                   | Generated 512 × 512 window/README mark (`diffpane.png`) and 180 × 180 `apple-touch-icon.png`   |
| [`public/img/favicons/`](public/img/favicons/) | Generated 16, 32, and 48 px PNG favicons and multi-size `favicon.ico`                          |

## Regenerate icons

Run from the repository root on macOS (uses `sips` and `iconutil` via the [icon generator](../app/tooling/icons/README.md)):

```sh
pnpm run build:icons
```
