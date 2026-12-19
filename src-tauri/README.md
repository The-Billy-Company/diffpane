---
doc_radar:
  sentinels:
    - file: src-tauri/src/host/workspace/bridge.rs
      contains: ['desktop_connect', 'desktop_invoke', 'desktop_send']
    - file: src-tauri/src/host/mod.rs
      contains: ['tauri_plugin_dialog', 'tauri_plugin_opener', 'tauri_plugin_clipboard_manager']
---

# Tauri Desktop Host

`src-tauri/` is Diffpane's thin Rust Tauri 2 host. It owns native macOS windows, menus, Keychain access, Trash, loopback media streaming, and the isolated terminal child WebView—while delegating Git, file watching, encrypted storage, and language servers to a single Node.js [workspace service](../app/backend/README.md) over private standard I/O.

| Path                             | Owns                                                                                                                                                                                                                                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/host/`](src/host/)         | App lifecycle, stdio sidecar wire (`wire.rs`), per-WebView IPC bridge (`workspace/bridge.rs`), window policy (`workspace/windows.rs`), native menus, and macOS platform services (`platform/`: Keychain, Trash, dialogs, opener, clipboard, legacy preference migration, memory-pressure diagnostics) |
| [`src/media/`](src/media/)       | Loopback `axum` server streaming authorized working-tree images, audio, and video with byte-range support while rejecting external symlinks and out-of-repo paths                                                                                                                                     |
| [`src/terminal/`](src/terminal/) | Isolated child WebView (`terminal.html`) for the docked shell, with separate layout, focus tracking, and confirmation prompts                                                                                                                                                                         |
| [`capabilities/`](capabilities/) | Tauri 2 capability allowlists separating workspace views (`workspace.json`) from the restricted terminal view (`terminal.json`)                                                                                                                                                                       |

## Trust boundaries

- **Per-window IPC isolation**: The host derives workspace identity from the calling WebView, gives each view its own event channel, and enforces allowlisted invoke/send surfaces in `bridge.rs` and `capabilities/`.
- **Locked-down WebKit views**: Workspace windows allow navigation only to the app origin or `blob:` URLs, and deny new windows, downloads, and web permissions.
- **Capability-scoped media**: Every media URL carries an unguessable per-workspace token resolved through the backend and revoked when the window closes.

## Commands

Run from the repository root:

```sh
pnpm run dev .                                             # run Diffpane from source against this checkout
cargo test --locked --manifest-path src-tauri/Cargo.toml   # run the Rust host tests
```

See the [macOS distribution guide](../app/tooling/distribution/README.md) for signing, notarization, and Box packaging.
