use std::path::{Component, Path, PathBuf};
use std::sync::Arc;

use obb_assets::{EntryMeta, Kind, SourceSummary, convert, formats, source};
use serde_json::Value;
use tauri::State;

use crate::state::AppState;

type CmdResult<T> = Result<T, String>;

fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}

#[tauri::command]
pub async fn open_source(path: String, state: State<'_, AppState>) -> CmdResult<SourceSummary> {
    let opened = tauri::async_runtime::spawn_blocking(move || source::open(Path::new(&path)))
        .await
        .map_err(err)?
        .map_err(err)?;
    let summary = opened.summary().clone();
    state.replace(Arc::from(opened))?;
    Ok(summary)
}

/// What to open at startup: `obbtracter [source] [entry]`, or `OBB_OPEN` / `OBB_SELECT`.
#[derive(serde::Serialize)]
pub struct Launch {
    source: Option<String>,
    entry: Option<String>,
}

#[tauri::command]
pub fn launch() -> Launch {
    let args: Vec<String> = std::env::args()
        .skip(1)
        .filter(|a| !a.starts_with('-'))
        .collect();
    let pick = |index: usize, var: &str| {
        args.get(index)
            .cloned()
            .or_else(|| std::env::var(var).ok())
            .filter(|value| !value.is_empty())
    };
    Launch {
        source: pick(0, "OBB_OPEN"),
        entry: pick(1, "OBB_SELECT"),
    }
}

#[tauri::command]
pub fn list_entries(state: State<'_, AppState>) -> CmdResult<Vec<EntryMeta>> {
    Ok(state.current()?.entries().to_vec())
}

fn kind_of(source: &dyn source::Source, path: &str) -> CmdResult<Kind> {
    source
        .entries()
        .iter()
        .find(|e| e.path == path)
        .map(|e| e.kind)
        .ok_or_else(|| format!("entry not found: {path}"))
}

/// Text content (gunzipped for json-gz), lossy UTF-8.
#[tauri::command]
pub async fn read_text(path: String, state: State<'_, AppState>) -> CmdResult<String> {
    let source = state.current()?;
    tauri::async_runtime::spawn_blocking(move || {
        let kind = kind_of(source.as_ref(), &path)?;
        let asset = convert::for_web(kind, source.read(&path).map_err(err)?).map_err(err)?;
        Ok(String::from_utf8_lossy(&asset.bytes).into_owned())
    })
    .await
    .map_err(err)?
}

/// First `len` bytes (capped at 1 MiB) for the hex view.
#[tauri::command]
pub async fn read_head(path: String, len: usize, state: State<'_, AppState>) -> CmdResult<Vec<u8>> {
    let source = state.current()?;
    tauri::async_runtime::spawn_blocking(move || {
        let mut bytes = source.read(&path).map_err(err)?;
        bytes.truncate(len.min(1 << 20));
        Ok(bytes)
    })
    .await
    .map_err(err)?
}

/// Structured decode for Disney formats; null when the kind has no decoder.
#[tauri::command]
pub async fn decode_entry(path: String, state: State<'_, AppState>) -> CmdResult<Option<Value>> {
    let source = state.current()?;
    tauri::async_runtime::spawn_blocking(move || {
        let kind = kind_of(source.as_ref(), &path)?;
        let bytes = source.read(&path).map_err(err)?;
        formats::decode(kind, &bytes).transpose().map_err(err)
    })
    .await
    .map_err(err)?
}

/// `path` as a relative path that cannot leave the extraction root.
fn contained(path: &str) -> CmdResult<&Path> {
    let path = Path::new(path);
    match path.components().all(|c| matches!(c, Component::Normal(_))) {
        true => Ok(path),
        false => Err(format!(
            "refusing to extract outside destination: {}",
            path.display()
        )),
    }
}

/// Write entries under `dest`, keeping their paths. Kinds enabled in `options`
/// are written in their web form (TIFF as PNG, audio as WAV, gzip unpacked).
#[tauri::command]
pub async fn extract(
    paths: Vec<String>,
    dest: String,
    options: convert::ExtractOptions,
    state: State<'_, AppState>,
) -> CmdResult<usize> {
    let source = state.current()?;
    tauri::async_runtime::spawn_blocking(move || {
        let root = PathBuf::from(dest);
        for path in &paths {
            let kind = kind_of(source.as_ref(), path)?;
            let bytes = source.read(path).map_err(err)?;
            let (bytes, relative) = match options.converts(kind) {
                true => {
                    let asset = convert::for_web(kind, bytes).map_err(err)?;
                    (asset.bytes, convert::web_file_name(path, kind))
                }
                false => (bytes, path.clone()),
            };
            let target = root.join(contained(&relative)?);
            if let Some(parent) = target.parent() {
                std::fs::create_dir_all(parent).map_err(err)?;
            }
            std::fs::write(&target, bytes).map_err(err)?;
        }
        Ok(paths.len())
    })
    .await
    .map_err(err)?
}
