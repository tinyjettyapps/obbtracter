//! `.xic` image catalogues (sprite atlases), read by `sdr::ImageCatalogue::load`
//! (libApplication.so @ 0x8d3fa0); each record becomes an `sdr::Image`
//! (@ 0x9198d4) holding a texture plus a source rectangle.
//!
//! ```text
//! u16      sprite count
//! sprite*  u8 len, name bytes        (PString)
//!          u8 len, image file name   (PString, e.g. "ui_theme.png")
//!          u16 x, u16 y, u16 w, u16 h  (source rectangle in the image, pixels)
//! ```
//!
//! All integers are big-endian; the file ends exactly after the last sprite. The
//! loader passes the image name unchanged to the texture manager, which resolves
//! it through the engine's asset resolver; in the shipped OBB every image sits
//! next to its `.xic` (`@2` variants name their own `@2.png`).
//!
//! Shipped data has 6 of 1887 rects spilling past their PNG: five by 1 px, and
//! `PuffleRoundup/title_bg.xic` declaring 1364x768 on a 1024x1024 image. The native
//! binary names only the sibling `pufflerounduptitle_bg` (1668x768 on 2048x1024),
//! so containment of rects in their image is not guaranteed.
use serde::Serialize;

use super::Reader;
use crate::Result;

const FORMAT: &str = "atlas";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Sprite {
    pub name: String,
    pub image: String,
    pub x: u16,
    pub y: u16,
    pub w: u16,
    pub h: u16,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Atlas {
    pub sprites: Vec<Sprite>,
}

/// Parses a `.xic` atlas; fails on truncation, bad UTF-8 or trailing bytes.
pub fn parse(bytes: &[u8]) -> Result<Atlas> {
    let mut reader = Reader::new(FORMAT, bytes);
    let count = reader.u16("sprite count")?;
    let mut sprites = Vec::with_capacity(usize::from(count).min(bytes.len() / 10));
    for _ in 0..count {
        sprites.push(Sprite {
            name: reader.pstring("sprite name")?,
            image: reader.pstring("image name")?,
            x: reader.u16("x")?,
            y: reader.u16("y")?,
            w: reader.u16("width")?,
            h: reader.u16("height")?,
        });
    }
    reader.finish()?;
    Ok(Atlas { sprites })
}
