//! Sample-driven checks against an extracted OBB (`CP_OBB_DIR`, default `/tmp/cp/obb`);
//! skipped when the directory is missing. Run with `--nocapture` to see the reports.
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

use obb_assets::Kind;
use obb_assets::formats::{self, anim, atlas, strings};

fn sample_root() -> Option<PathBuf> {
    let root = PathBuf::from(std::env::var("CP_OBB_DIR").unwrap_or_else(|_| "/tmp/cp/obb".into()));
    root.is_dir().then_some(root)
}

fn collect(dir: &Path, keep: &dyn Fn(&str) -> bool, out: &mut Vec<PathBuf>) {
    let Ok(read) = fs::read_dir(dir) else { return };
    for entry in read.flatten() {
        let path = entry.path();
        match path.is_dir() {
            true => collect(&path, keep, out),
            false => {
                let name = entry.file_name().to_string_lossy().into_owned();
                if keep(&name) {
                    out.push(path);
                }
            }
        }
    }
}

fn samples(keep: &dyn Fn(&str) -> bool) -> Option<Vec<PathBuf>> {
    let root = sample_root()?;
    let mut out = Vec::new();
    collect(&root, keep, &mut out);
    out.sort();
    Some(out)
}

/// PNG dimensions from the IHDR chunk, `None` for anything that is not a PNG.
fn png_size(path: &Path) -> Option<(u32, u32)> {
    let head = fs::read(path).ok()?;
    let head = head.get(..24)?;
    if &head[..8] != b"\x89PNG\r\n\x1a\n" || &head[12..16] != b"IHDR" {
        return None;
    }
    let be = |b: &[u8]| u32::from_be_bytes([b[0], b[1], b[2], b[3]]);
    Some((be(&head[16..20]), be(&head[20..24])))
}

/// Pixels by which a rect spills past the image on its worst axis (0 when inside).
fn overshoot(size: (u32, u32), rect: (u16, u16, u16, u16)) -> u32 {
    let (x, y, w, h) = rect;
    let over_x = (u32::from(x) + u32::from(w)).saturating_sub(size.0);
    let over_y = (u32::from(y) + u32::from(h)).saturating_sub(size.1);
    over_x.max(over_y)
}

#[test]
fn string_tables_parse_to_eof_and_decode_accents() {
    let Some(files) = samples(&|n| n.starts_with("text__") && n.ends_with(".bin")) else {
        return;
    };
    assert_eq!(files.len(), 40, "expected 40 string tables");
    let mut total = 0;
    let mut shown: HashMap<&str, String> = HashMap::new();
    for path in &files {
        let table =
            strings::parse(&fs::read(path).unwrap()).unwrap_or_else(|e| panic!("{path:?}: {e}"));
        total += table.entries.len();
        let lang = path.file_stem().unwrap().to_str().unwrap();
        let lang = lang.strip_prefix("text__").unwrap();
        for entry in table.entries.iter().filter(|e| !e.value.is_ascii()) {
            shown
                .entry(lang)
                .or_insert_with(|| format!("{} = {}", entry.key, entry.value));
        }
    }
    eprintln!("string tables: {} parsed, {total} entries", files.len());
    for lang in ["fr", "pt", "es"] {
        eprintln!(
            "accent sample [{lang}]: {}",
            shown.get(lang).expect("no accented value")
        );
    }
    let fr = strings::parse(
        &fs::read(
            files
                .iter()
                .find(|p| p.ends_with("BeanCounter/text__fr.bin"))
                .unwrap(),
        )
        .unwrap(),
    )
    .unwrap();
    assert!(fr.entries.iter().any(|e| e.value == "Extrême"));
    let pt = strings::parse(
        &fs::read(
            files
                .iter()
                .find(|p| p.ends_with("BeanCounter/text__pt.bin"))
                .unwrap(),
        )
        .unwrap(),
    )
    .unwrap();
    assert!(pt.entries.iter().any(|e| e.value == "Instruções"));
}

#[test]
fn atlases_parse_to_eof_and_rects_fit_their_png() {
    let Some(files) = samples(&|n| n.ends_with(".xic")) else {
        return;
    };
    assert_eq!(files.len(), 226, "expected 226 atlases");
    let (mut sprites, mut missing_atlases, mut missing_refs, mut checked) = (0, 0, 0, 0);
    let mut outside = Vec::new();
    for path in &files {
        let parsed =
            atlas::parse(&fs::read(path).unwrap()).unwrap_or_else(|e| panic!("{path:?}: {e}"));
        sprites += parsed.sprites.len();
        let dir = path.parent().unwrap();
        let mut absent = false;
        for sprite in &parsed.sprites {
            match png_size(&dir.join(&sprite.image)) {
                None => {
                    absent = true;
                    missing_refs += 1;
                }
                Some(size) => {
                    checked += 1;
                    let over = overshoot(size, (sprite.x, sprite.y, sprite.w, sprite.h));
                    if over > 0 {
                        let rect = (sprite.x, sprite.y, sprite.w, sprite.h);
                        outside.push((
                            over,
                            format!("{path:?}: {} {rect:?} in {size:?}", sprite.name),
                        ));
                    }
                }
            }
        }
        missing_atlases += usize::from(absent);
    }
    eprintln!(
        "atlases: {} parsed, {sprites} sprites, {checked} rects checked against PNG IHDR",
        files.len()
    );
    eprintln!("atlases referencing absent images: {missing_atlases} ({missing_refs} sprite refs)");
    eprintln!("atlas rects outside their PNG: {:#?}", outside);
    assert_eq!(outside.len(), 6, "known authoring overshoots changed");
    let large: Vec<_> = outside.iter().filter(|(over, _)| *over > 1).collect();
    assert!(
        large.len() == 1 && large[0].1.contains("title_bg.xic"),
        "unexpected large overshoots: {large:?}"
    );
}

#[test]
fn animations_parse_to_eof_with_valid_references() {
    let Some(files) = samples(&|n| n.ends_with(".xnm")) else {
        return;
    };
    assert_eq!(files.len(), 715, "expected 715 animations");
    let (mut frames, mut clips, mut steps, mut missing_anims) = (0, 0, 0, 0);
    let (mut problems, mut outside) = (Vec::new(), Vec::new());
    for path in &files {
        let parsed =
            anim::parse(&fs::read(path).unwrap()).unwrap_or_else(|e| panic!("{path:?}: {e}"));
        frames += parsed.frames.len();
        clips += parsed.animations.len();
        let dir = path.parent().unwrap();
        let mut absent = false;
        for frame in &parsed.frames {
            match png_size(&dir.join(&frame.image)) {
                None => absent = true,
                Some(size) => {
                    let rect = (frame.x, frame.y, frame.w, frame.h);
                    let over = overshoot(size, rect);
                    if over > 0 {
                        outside.push((over, format!("{path:?}: {rect:?} in {size:?}")));
                    }
                }
            }
        }
        for step in parsed.animations.iter().flat_map(|c| &c.steps) {
            steps += 1;
            if usize::from(step.frame) >= parsed.frames.len() || step.duration_ms < 0 {
                problems.push(format!("{path:?}: bad step {step:?}"));
            }
        }
        missing_anims += usize::from(absent);
    }
    eprintln!(
        "animations: {} parsed, {frames} frames, {clips} clips, {steps} steps, {missing_anims} with absent images",
        files.len()
    );
    eprintln!("animation frame rects outside their PNG: {:#?}", outside);
    assert_eq!(outside.len(), 5, "known authoring overshoots changed");
    assert!(
        outside.iter().all(|(over, _)| *over <= 2),
        "large overshoot: {outside:?}"
    );
    assert!(
        problems.is_empty(),
        "{} problems: {:#?}",
        problems.len(),
        &problems[..problems.len().min(10)]
    );
}

#[test]
fn decode_emits_frontend_json_for_samples() {
    let Some(root) = sample_root() else { return };
    let table = fs::read(root.join("assets/res/text__fr.bin")).unwrap();
    let json = formats::decode(Kind::StringTable, &table).unwrap().unwrap();
    assert_eq!(
        json["entries"][0],
        serde_json::json!({ "key": "STR_TITLE", "value": "Club Penguin Mini-Jeux" })
    );
    let xic = fs::read(root.join("assets/res/ui_theme.xic")).unwrap();
    let json = formats::decode(Kind::Atlas, &xic).unwrap().unwrap();
    assert_eq!(
        json["sprites"][0],
        serde_json::json!({ "name": "button_default", "image": "ui_theme.png", "x": 1, "y": 1, "w": 100, "h": 64 })
    );
    let xnm = fs::read(root.join("assets/res/SmoothieSmash/ss_clock_idle.xnm")).unwrap();
    let json = formats::decode(Kind::Animation, &xnm).unwrap().unwrap();
    assert_eq!(json["images"], serde_json::json!(["ss_fruit_04.png"]));
    assert_eq!(json["frames"][0]["w"], 87);
    assert_eq!(json["animations"][0]["name"], "ss_clock_idle");
    assert_eq!(json["animations"][0]["steps"][0]["durationMs"], 90);
    assert!(formats::decode(Kind::Png, &xnm).is_none());
}

#[test]
fn malformed_input_errors_without_panicking() {
    let strings_ok = [0, 1, 0, 1, b'k', 0, 2, b'v', b'v'];
    let atlas_ok = [0, 1, 1, b'a', 1, b'p', 0, 1, 0, 2, 0, 3, 0, 4];
    let anim_ok = [
        0, 1, 0, 1, 0, 2, 0, 3, 0, 4, 1, b'p', 0, 1, 1, b'c', 0, 1, 0, 0, 0, 0, 0, 90, 0, 0, 0, 0,
    ];
    type Parse = fn(&[u8]) -> bool;
    let cases: [(&[u8], Parse); 3] = [
        (&strings_ok, |b| strings::parse(b).is_ok()),
        (&atlas_ok, |b| atlas::parse(b).is_ok()),
        (&anim_ok, |b| anim::parse(b).is_ok()),
    ];
    for (good, parse) in cases {
        assert!(parse(good));
        for cut in 0..good.len() {
            assert!(!parse(&good[..cut]), "prefix of {cut} bytes must fail");
        }
        let mut trailing = good.to_vec();
        trailing.push(0);
        assert!(!parse(&trailing), "trailing byte must fail");
    }
    assert!(
        strings::parse(&[0, 1, 0, 1, 0xff, 0, 0]).is_err(),
        "invalid UTF-8 must fail"
    );
    assert!(strings::parse(&[0xff, 0xff]).is_err());
}
