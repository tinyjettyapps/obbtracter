//! `obb` URI scheme: serves entries of the open source, converted for the
//! WebView (TIFF -> PNG, audio -> WAV), with single-range support so `<audio>`
//! can seek. The frontend builds URLs with `convertFileSrc(path, "obb")`.
use std::sync::Arc;

use obb_assets::convert::{self, WebAsset};
use percent_encoding::percent_decode_str;
use tauri::http::{Request, Response, StatusCode, header};
use tauri::{Manager, UriSchemeContext, UriSchemeResponder, Wry};

use crate::state::AppState;

pub const SCHEME: &str = "obb";

pub fn handle(
    ctx: UriSchemeContext<'_, Wry>,
    request: Request<Vec<u8>>,
    responder: UriSchemeResponder,
) {
    let app = ctx.app_handle().clone();
    std::thread::spawn(move || {
        let response = match serve(app.state::<AppState>().inner(), &request) {
            Ok(response) => response,
            Err(message) => plain(StatusCode::NOT_FOUND, message),
        };
        responder.respond(response);
    });
}

fn plain(status: StatusCode, message: String) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, "text/plain")
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .body(message.into_bytes())
        .expect("static response")
}

fn serve(state: &AppState, request: &Request<Vec<u8>>) -> Result<Response<Vec<u8>>, String> {
    let path = percent_decode_str(request.uri().path().trim_start_matches('/'))
        .decode_utf8()
        .map_err(|e| e.to_string())?
        .into_owned();
    let asset = asset(state, &path)?;
    let range = request
        .headers()
        .get(header::RANGE)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| parse_range(v, asset.bytes.len()));
    let builder = Response::builder()
        .header(header::CONTENT_TYPE, asset.mime)
        .header(header::ACCEPT_RANGES, "bytes")
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*");
    let response = match range {
        Some((start, end)) => builder
            .status(StatusCode::PARTIAL_CONTENT)
            .header(
                header::CONTENT_RANGE,
                format!("bytes {start}-{end}/{}", asset.bytes.len()),
            )
            .body(asset.bytes[start..=end].to_vec()),
        None => builder.status(StatusCode::OK).body(asset.bytes.clone()),
    };
    response.map_err(|e| e.to_string())
}

fn asset(state: &AppState, path: &str) -> Result<Arc<WebAsset>, String> {
    let mut last = state.last_asset.lock().map_err(|e| e.to_string())?;
    if let Some((cached, asset)) = last.as_ref().filter(|(p, _)| p == path) {
        let _ = cached;
        return Ok(asset.clone());
    }
    let source = state.current()?;
    let kind = source
        .entries()
        .iter()
        .find(|e| e.path == path)
        .map(|e| e.kind)
        .ok_or_else(|| format!("entry not found: {path}"))?;
    let bytes = source.read(path).map_err(|e| e.to_string())?;
    let asset = Arc::new(convert::for_web(kind, bytes).map_err(|e| e.to_string())?);
    *last = Some((path.to_string(), asset.clone()));
    Ok(asset)
}

/// `bytes=a-b`, `bytes=a-` or `bytes=-n` against `len`; inclusive bounds.
fn parse_range(value: &str, len: usize) -> Option<(usize, usize)> {
    let (start, end) = value
        .strip_prefix("bytes=")?
        .split(',')
        .next()?
        .split_once('-')?;
    let last = len.checked_sub(1)?;
    let (start, end) = match (start.trim(), end.trim()) {
        ("", n) => (len.saturating_sub(n.parse().ok()?), last),
        (s, "") => (s.parse().ok()?, last),
        (s, e) => (s.parse().ok()?, e.parse::<usize>().ok()?.min(last)),
    };
    (start <= end).then_some((start, end))
}
