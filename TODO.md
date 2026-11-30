# TODO

## Server-file 3D formats (.mmf / .mmt / .mma)

All three are zlib-compressed KAPD containers: `"KAPD"`, u16 entry count, u32 size per entry,
then per entry a u16-length name, then the payloads in the same order (little-endian).
Reference reader: `/tmp/cp/tools/mmf/kapd.py`. They live in `Club Penguin Mobile Server Files.zip`, not the OBB.

| Ext | Count | Sub-entries |
|---|---|---|
| `.mmf` mesh | 2,519 | `desc` (VKB$), `vertex-N`, `index-N`, `Color-Unused-uv-N`, `Color-N.bkv`, `heatmap` (LE TIFF), `skeleton`, `transform`; avatar items embed PNG `Color-0` / `Toon-0` |
| `.mmt` room texture | 1,724 | PVR v3, 1024x1024; android = ETC1 (fmt 6) + separate `Color-0-Alpha`; ipad2 = PVRTC 4bpp RGBA (fmt 3) |
| `.mma` animation | 533 | `desc` (Maya source, frameRate, numFrames, channels), `joint`, `transform` |

### Tier 1: container and texture viewer
- [ ] Sniff zlib + KAPD for `.mmf` / `.mmt` / `.mma`; list sub-entries as tree children
- [ ] Decode PVR3 ETC1 and PVRTC 4bpp to PNG (`texture2ddecoder` 0.1.2); merge android colour + alpha
- [ ] Preview embedded PNG and heatmap TIFF with the existing image preview
- [ ] Parse `desc` VKB$ key-value block into a JSON tree
- [ ] Extract with conversion (textures to PNG)

### Tier 2: 3D mesh and animation playback
- [ ] Reverse-engineer vertex/index layout and VKB value types from `libApplication.so`
- [ ] Mesh render (prior art: github.com/Minileandro/ClubPenguinAPP-Decompiler, mesh to .obj, no UVs/rig)
- [ ] Skeleton + `.mma` joint/transform playback

## Explorer (existing)
- [ ] `.xnm` animation preview (format decoded in `crates/obb-assets/src/formats/anim.rs`; currently hex)
- [ ] Test Open dialog, Extract (selected / folder, with and without conversion), audio playback
- [ ] Missing entry selected via `OBB_SELECT` shows "unreadable"; should say not found
