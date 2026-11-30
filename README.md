# Obbtracter

Browse, preview and extract the contents of Android OBB expansion files, APKs, zip and 7z archives, or plain folders.

![Version](https://img.shields.io/badge/version-0.0.1-blue)
![Platform](https://img.shields.io/badge/platform-macOS-lightgrey?logo=apple)
![Tauri](https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-2024-000000?logo=rust)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)

## Features

- **Open anything archive-shaped**: `.obb`, `.apk`, `.zip`, `.7z`, or a folder. Open from the toolbar, by drag and drop, or from the command line.
- **Content sniffing**: file kinds come from magic bytes, not extensions, so mislabelled files are still recognised (`.caf` that is really Ogg, `.dta` that is really AAC).
- **Previews**: images (TIFF transcoded to PNG), audio player (transcoded to WAV), JSON tree (including `.json.gz`), text, and hex.
- **Virtualised tree** that stays fast with tens of thousands of entries, path search, and type filters.
- **Gallery view** of every image in the selected folder.
- **Extraction**:
  - **Selected**: click, `Cmd`/`Ctrl`+click to toggle, `Shift`+click for a range.
  - **Folder**: the selected folder, recursively.
  - **Matching**: every entry that matches the current search and type filter, e.g. pick **Images** and extract all images in the archive.
  - Conversion on extract, toggled per rule in **Settings** (`Cmd`+`,`): TIFF to PNG, audio to WAV, gzip unpacking.
- **About** tab in the Settings window with version and build info.
- **Game format decoders** for the Club Penguin mobile engine: `text__*.bin` string tables and `.xic` sprite atlases with sprite overlays.

## Install

### Homebrew

```sh
brew install --cask tinyjettyapps/tap/obbtracter
```

### Manual

Download the `.dmg` from [Releases](https://github.com/tinyjettyapps/obbtracter/releases), open it and drag Obbtracter to Applications.

## Usage

Launch the app and open a file or folder, or pass them on the command line:

```sh
/Applications/Obbtracter.app/Contents/MacOS/obbtracter <archive> [entry]
```

| Argument / variable | Purpose |
|---|---|
| `<archive>` or `OBB_OPEN` | Archive or folder to open at startup |
| `[entry]` or `OBB_SELECT` | Entry path to select once opened, e.g. `assets/res/text__en.bin` |

## Development

Requirements: Rust 1.93+, Node.js 22+, pnpm, and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform.

```sh
pnpm install
pnpm tauri dev                     # run with hot reload
pnpm tauri build --bundles app,dmg # release build in target/release/bundle/
```

Checks:

```sh
pnpm exec tsc --noEmit
pnpm exec biome check src
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
```

### Layout

```
crates/obb-assets/   archive sources, kind sniffing, converters and format decoders (no UI)
src-tauri/           Tauri shell: commands, obb:// asset protocol, app state
src/                 React UI: tree, filters, previews, extraction
```

Previews never send file bytes over IPC. The UI loads entries through a custom `obb://` protocol, and the backend converts them on the fly where the webview cannot show or play the original format.

## Roadmap

See [TODO.md](TODO.md).
