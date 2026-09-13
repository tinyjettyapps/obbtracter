use std::io::Cursor;

use image::ImageFormat;

use crate::{Error, Result};

/// Decode a TIFF and re-encode it as PNG.
pub fn tiff_to_png(bytes: &[u8]) -> Result<Vec<u8>> {
    let decoded = image::load_from_memory_with_format(bytes, ImageFormat::Tiff)
        .map_err(|e| Error::decode("tiff", e.to_string()))?;
    let mut png = Cursor::new(Vec::new());
    decoded
        .write_to(&mut png, ImageFormat::Png)
        .map_err(|e| Error::decode("png", e.to_string()))?;
    Ok(png.into_inner())
}
