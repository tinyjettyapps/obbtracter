//! Conversion to formats a WebView can display or play.
pub mod audio;
pub mod image;

use std::io::Read;

use flate2::read::MultiGzDecoder;

use crate::{Error, Kind, Result};

/// Bytes plus MIME type ready to serve to the WebView.
#[derive(Debug)]
pub struct WebAsset {
    pub mime: &'static str,
    pub bytes: Vec<u8>,
}

/// Convert raw entry bytes for display: TIFF -> PNG, audio -> WAV, JSON.gz ->
/// JSON; everything else passes through with its MIME type.
pub fn for_web(kind: Kind, bytes: Vec<u8>) -> Result<WebAsset> {
    let converted = |mime, bytes| Ok(WebAsset { mime, bytes });
    match kind {
        Kind::Tiff => converted("image/png", image::tiff_to_png(&bytes)?),
        Kind::Ogg | Kind::Aac | Kind::Mp3 | Kind::M4a | Kind::Wav => {
            converted("audio/wav", audio::to_wav(kind, bytes)?)
        }
        Kind::JsonGz => converted("application/json", gunzip(&bytes)?),
        Kind::Gzip => converted("application/octet-stream", gunzip(&bytes)?),
        Kind::Font => converted(font_mime(&bytes), bytes),
        _ => converted(passthrough_mime(kind), bytes),
    }
}

fn passthrough_mime(kind: Kind) -> &'static str {
    match kind {
        Kind::Png => "image/png",
        Kind::Jpeg => "image/jpeg",
        Kind::Gif => "image/gif",
        Kind::Json => "application/json",
        Kind::Xml => "application/xml",
        Kind::Text => "text/plain",
        _ => "application/octet-stream",
    }
}

fn font_mime(bytes: &[u8]) -> &'static str {
    match bytes.starts_with(b"OTTO") {
        true => "font/otf",
        false => "font/ttf",
    }
}

fn gunzip(bytes: &[u8]) -> Result<Vec<u8>> {
    let mut out = Vec::with_capacity(bytes.len().saturating_mul(4));
    MultiGzDecoder::new(bytes)
        .read_to_end(&mut out)
        .map_err(|e| Error::decode("gzip", e.to_string()))?;
    Ok(out)
}

/// Which conversions extraction applies. Each flag covers a group of kinds;
/// kinds outside every enabled group are written unchanged.
#[derive(Debug, Clone, Copy, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractOptions {
    pub tiff_to_png: bool,
    pub audio_to_wav: bool,
    pub gunzip: bool,
}

impl ExtractOptions {
    pub fn converts(&self, kind: Kind) -> bool {
        match kind {
            Kind::Tiff => self.tiff_to_png,
            Kind::Ogg | Kind::Aac | Kind::Mp3 | Kind::M4a | Kind::Wav => self.audio_to_wav,
            Kind::JsonGz | Kind::Gzip => self.gunzip,
            _ => false,
        }
    }
}

/// File name for an entry written in its web form (`a/b.tif` -> `a/b.png`).
pub fn web_file_name(path: &str, kind: Kind) -> String {
    match kind {
        Kind::Tiff => with_extension(path, "png"),
        Kind::Ogg | Kind::Aac | Kind::Mp3 | Kind::M4a | Kind::Wav => with_extension(path, "wav"),
        Kind::JsonGz | Kind::Gzip => match path.strip_suffix(".gz") {
            Some(stem) => stem.to_string(),
            None => path.to_string(),
        },
        _ => path.to_string(),
    }
}

/// Replace the last extension of the file name (appending one when absent).
fn with_extension(path: &str, extension: &str) -> String {
    let name_start = path.rfind('/').map_or(0, |slash| slash + 1);
    let stem_end = match path[name_start..].rfind('.') {
        Some(dot) if dot > 0 => name_start + dot,
        _ => path.len(),
    };
    format!("{}.{extension}", &path[..stem_end])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn extract_options_gate_each_group() {
        let none = ExtractOptions::default();
        assert!(
            !none.converts(Kind::Tiff) && !none.converts(Kind::Ogg) && !none.converts(Kind::JsonGz)
        );

        let audio = ExtractOptions {
            audio_to_wav: true,
            ..none
        };
        assert!(audio.converts(Kind::Aac) && audio.converts(Kind::Mp3));
        assert!(!audio.converts(Kind::Tiff) && !audio.converts(Kind::Gzip));

        let all = ExtractOptions {
            tiff_to_png: true,
            audio_to_wav: true,
            gunzip: true,
        };
        assert!(all.converts(Kind::Tiff) && all.converts(Kind::Gzip));
        assert!(!all.converts(Kind::Png) && !all.converts(Kind::Font));
    }
}
