//! Integration tests against the real OBB. Set `CP_OBB` to the OBB path; the
//! tests print a note and pass when it is unset.
use std::collections::BTreeMap;
use std::path::PathBuf;
use std::time::Instant;

use obb_assets::convert::{for_web, web_file_name};
use obb_assets::source::{Source, open};
use obb_assets::{EntryMeta, Kind};
use rayon::prelude::*;

const EXPECTED_ENTRIES: usize = 5215;
const WAV_HEADER_LEN: usize = 44;

fn open_obb() -> Option<Box<dyn Source>> {
    let Some(path) = std::env::var_os("CP_OBB").map(PathBuf::from) else {
        println!("CP_OBB not set: skipping real OBB test");
        return None;
    };
    let started = Instant::now();
    let source = open(&path).expect("open OBB");
    println!(
        "opened {} entries in {:?}",
        source.entries().len(),
        started.elapsed()
    );
    Some(source)
}

fn extension(path: &str) -> String {
    let name = path.rsplit('/').next().unwrap_or(path);
    name.rsplit_once('.')
        .map_or_else(|| "(none)".to_string(), |(_, ext)| ext.to_ascii_lowercase())
}

fn of_kinds<'a>(source: &'a dyn Source, kinds: &[Kind]) -> Vec<&'a EntryMeta> {
    source
        .entries()
        .iter()
        .filter(|entry| kinds.contains(&entry.kind))
        .collect()
}

#[test]
fn obb_entries_and_kinds() {
    let Some(source) = open_obb() else { return };
    let entries = source.entries();
    assert_eq!(entries.len(), EXPECTED_ENTRIES);
    assert_eq!(source.summary().entries, EXPECTED_ENTRIES);
    assert!(
        entries.windows(2).all(|pair| pair[0].path < pair[1].path),
        "entries sorted"
    );

    let mut histogram: BTreeMap<Kind, usize> = BTreeMap::new();
    let mut unknown: BTreeMap<String, usize> = BTreeMap::new();
    for entry in entries {
        *histogram.entry(entry.kind).or_default() += 1;
        if entry.kind == Kind::Unknown {
            *unknown.entry(extension(&entry.path)).or_default() += 1;
        }
    }
    println!("kind histogram: {histogram:?}");
    println!("unknown extensions: {unknown:?}");
}

#[test]
fn obb_reads_match_entry_sizes_in_parallel() {
    let Some(source) = open_obb() else { return };
    source.entries().par_iter().for_each(|entry| {
        let bytes = source
            .read(&entry.path)
            .unwrap_or_else(|e| panic!("{}: {e}", entry.path));
        assert_eq!(bytes.len() as u64, entry.size, "{}", entry.path);
    });
}

#[test]
fn obb_tiffs_convert_to_png() {
    let Some(source) = open_obb() else { return };
    let tiffs = of_kinds(source.as_ref(), &[Kind::Tiff]);
    let failures: Vec<String> = tiffs
        .par_iter()
        .filter_map(|entry| {
            let bytes = match source.read(&entry.path) {
                Ok(bytes) => bytes,
                Err(e) => return Some(format!("{}: {e}", entry.path)),
            };
            match for_web(Kind::Tiff, bytes) {
                Ok(asset) if asset.mime == "image/png" && asset.bytes.starts_with(b"\x89PNG") => {
                    None
                }
                Ok(_) => Some(format!("{}: not a PNG", entry.path)),
                Err(e) => Some(format!("{}: {e}", entry.path)),
            }
        })
        .collect();
    println!(
        "tiff: {} ok, {} failed",
        tiffs.len() - failures.len(),
        failures.len()
    );
    assert!(failures.is_empty(), "{failures:#?}");
    assert!(!tiffs.is_empty());
}

#[test]
fn obb_audio_converts_to_wav() {
    let Some(source) = open_obb() else { return };
    let audio = of_kinds(
        source.as_ref(),
        &[Kind::Ogg, Kind::Aac, Kind::Mp3, Kind::M4a, Kind::Wav],
    );
    let results: Vec<(Kind, Result<usize, String>)> = audio
        .par_iter()
        .map(|entry| {
            let outcome = source
                .read(&entry.path)
                .map_err(|e| e.to_string())
                .and_then(|bytes| for_web(entry.kind, bytes).map_err(|e| e.to_string()))
                .and_then(
                    |asset| match (asset.mime, asset.bytes.get(..4), asset.bytes.len()) {
                        ("audio/wav", Some(b"RIFF"), len) if len > WAV_HEADER_LEN => {
                            let pcm = &asset.bytes[WAV_HEADER_LEN..];
                            let rate = u32::from_le_bytes(asset.bytes[24..28].try_into().unwrap());
                            match (
                                pcm.iter().any(|byte| *byte != 0),
                                (8_000..=96_000).contains(&rate),
                            ) {
                                (true, true) => Ok(pcm.len()),
                                (false, _) => Err("decoded audio is entirely silent".to_string()),
                                (_, false) => Err(format!("implausible sample rate {rate}")),
                            }
                        }
                        _ => Err("output is not a non-empty WAV".to_string()),
                    },
                )
                .map_err(|e| format!("{}: {e}", entry.path));
            (entry.kind, outcome)
        })
        .collect();

    let mut per_kind: BTreeMap<Kind, (usize, usize)> = BTreeMap::new();
    let mut failures = Vec::new();
    for (kind, outcome) in results {
        let counts = per_kind.entry(kind).or_default();
        match outcome {
            Ok(_) => counts.0 += 1,
            Err(message) => {
                counts.1 += 1;
                failures.push(message);
            }
        }
    }
    println!("audio (ok, failed) per kind: {per_kind:?}");
    assert!(failures.is_empty(), "{failures:#?}");
    assert!(!audio.is_empty());
}

#[test]
fn web_names_follow_conversion() {
    assert_eq!(web_file_name("a/b.tif", Kind::Tiff), "a/b.png");
    assert_eq!(web_file_name("a/b.caf", Kind::Ogg), "a/b.wav");
    assert_eq!(web_file_name("a/b.dta", Kind::Aac), "a/b.wav");
    assert_eq!(
        web_file_name("a.b/loc.json.gz", Kind::JsonGz),
        "a.b/loc.json"
    );
    assert_eq!(web_file_name("a/b.png", Kind::Png), "a/b.png");
}
