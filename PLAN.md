# Obbtracter — plan

Desktop explorer and extractor for the Club Penguin mobile app (v1.6.23) OBB and
related server-file dumps. Tauri 2 (Rust backend) + React 19 / Vite / Tailwind 4 /
Biome / pnpm (matches ~/clubpenguin.chat conventions).

## Inputs
- OBB (`main.15791.com.disney.cpcompanion_goo.obb`): stored (uncompressed) zip, 5,215 files, 163 MB.
- Any zip/APK.
- A folder (e.g. `/tmp/cp/serverfiles` media8 dump, 1.9k room files).

## Formats (verified by magic bytes)
| ext | real content | preview |
|---|---|---|
| png / jpg | image | `<img>` |
| tif | TIFF | transcode to PNG in Rust (WebView TIFF support is not portable) |
| caf | Ogg (`OggS`) | transcode to WAV in Rust (symphonia) |
| dta | ADTS AAC (`FFF9`) | transcode to WAV |
| mp3 / wav / m4a / ogg | audio | transcode to WAV (one uniform path) |
| json / xml / sty / txt | text | JSON tree / syntax text |
| json.gz | gzip JSON | gunzip then JSON tree |
| bin `text__*.bin` | BE string table: u16 header, (u16 len key, key, u16 len value, value)* | key/value table |
| xic | BE sprite atlas: u16 count, (u8 len name, name, u8 len image, image, u16 x,y,w,h ...)* | atlas image with rect overlay + sprite list |
| xnm | BE animation: references png + frame names, per-frame data | frame strip / playback (phase 3) |
| mmf / mma (server) | zlib'd KAPD container (see /tmp/cp/tools/mmf/kapd.py) | entry list (phase 3: mesh viewer) |
| other | unknown | hex view + header |

## Architecture
```
src-tauri/src/
  main.rs / lib.rs     tauri builder, state, command + protocol registration
  model.rs             shared serde types (EntryMeta, SourceSummary, EntryDetail, Kind)
  source/mod.rs        Source trait: list(), read(path)
  source/zip.rs        ZipSource (zip crate, Mutex<ZipArchive<File>>)
  source/dir.rs        DirSource (walkdir)
  sniff.rs             Kind detection: magic first, extension fallback
  convert/image.rs     TIFF -> PNG
  convert/audio.rs     any audio -> WAV (symphonia)
  formats/strings.rs   text__*.bin decoder
  formats/atlas.rs     .xic decoder
  formats/anim.rs      .xnm decoder (phase 3)
  commands.rs          open_source, list_entries, entry_detail, read_text, decode_structured, extract
  protocol.rs          `obb://localhost/<url-encoded path>` -> bytes + mime (converted where needed)
src/
  lib/api.ts           typed invoke wrappers + entryUrl(path); mirrors model.rs
  lib/tree.ts          flat entries -> folder tree
  components/          Toolbar, FileTree (virtualized), Preview (switch on kind),
                       ImagePreview, AudioPreview, JsonPreview, TextPreview,
                       HexPreview, StringTablePreview, AtlasPreview, GalleryView, DetailPanel
  App.tsx
```
- IPC: `list_entries` returns all metadata once (5k rows is small). Bytes never go
  through IPC; previews load `obb://` URLs (custom URI scheme protocol).
- One open source at a time, held in `tauri::State<Mutex<Option<Box<dyn Source>>>>`.
- Extract: selected paths or whole folder subtree to a chosen dir, preserving tree;
  option "convert" writes TIFF->PNG, caf->.ogg, dta->.aac rename / WAV.
- Dialogs via `tauri-plugin-dialog`.

## UI
- Left: search box (substring, path), kind filter chips with counts, virtualized tree
  (@tanstack/react-virtual), multi-select, context: extract.
- Right: preview by kind; detail panel (path, size, kind, magic hex, sha256 lazy).
- Folder selected: gallery grid of image thumbnails in that folder.
- Drag-and-drop a file/folder onto window to open.

## Phases
1. Scaffold, sources, sniff, protocol, tree, image/text/JSON/hex previews. Done when
   the real OBB opens, every file has a kind, and png/tif/json/gz preview.
2. Audio transcode + player, extract (+convert), gallery, search/filter, `.bin` string
   tables, `.xic` atlas overlay.
3. `.xnm` animation playback, mmf/KAPD entries + mesh preview (three.js), UI-layout
   preview from devicepng/config/*.json.

## Constraints
- Files <= 300 lines; `type` over `interface`; kebab-case filenames; PascalCase exports;
  switch over else-if; Conventional Commits, no AI attribution.
- Gates: `cargo clippy -- -D warnings`, `cargo test`, `pnpm tsc --noEmit`, `pnpm biome check`.
- Rust tests run against the real OBB when present (skip otherwise).

