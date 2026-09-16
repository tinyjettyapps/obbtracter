//! Decoders for the big-endian binary formats of the Club Penguin mobile app's
//! mini-game engine (`sdr`). Each module exposes a pure `parse(&[u8]) -> Result<T>`
//! returning a serde-serializable structure; [`decode`] wraps them as JSON.
//!
//! All three formats are read by `sdr::io::CommonBigEndianInputStream`
//! (libApplication.so) and share three primitives: big-endian `u16`/`i32`,
//! a "PString" (`u8` length + bytes, `CommonInputStream::readPString` @ 0x845158)
//! and a "UTF8 string" (`u16` length + UTF-8 bytes, `readUTF8` @ 0x8452fc).
pub mod anim;
pub mod atlas;
pub mod strings;

use serde::Serialize;
use serde_json::Value;

use crate::{Error, Kind, Result};

/// Bounds-checked big-endian cursor; every read returns an error instead of panicking.
pub(crate) struct Reader<'a> {
    format: &'static str,
    bytes: &'a [u8],
    pos: usize,
}

impl<'a> Reader<'a> {
    pub(crate) fn new(format: &'static str, bytes: &'a [u8]) -> Self {
        Self {
            format,
            bytes,
            pos: 0,
        }
    }

    fn fail(&self, what: &str) -> Error {
        Error::decode(self.format, format!("{what} at offset {}", self.pos))
    }

    fn take(&mut self, len: usize, what: &str) -> Result<&'a [u8]> {
        let end = self
            .pos
            .checked_add(len)
            .filter(|end| *end <= self.bytes.len());
        match end {
            Some(end) => {
                let slice = &self.bytes[self.pos..end];
                self.pos = end;
                Ok(slice)
            }
            None => Err(self.fail(&format!("unexpected end of data reading {what}"))),
        }
    }

    pub(crate) fn u8(&mut self, what: &str) -> Result<u8> {
        Ok(self.take(1, what)?[0])
    }

    pub(crate) fn u16(&mut self, what: &str) -> Result<u16> {
        let b = self.take(2, what)?;
        Ok(u16::from_be_bytes([b[0], b[1]]))
    }

    pub(crate) fn i16(&mut self, what: &str) -> Result<i16> {
        self.u16(what).map(|v| v as i16)
    }

    pub(crate) fn i32(&mut self, what: &str) -> Result<i32> {
        let b = self.take(4, what)?;
        Ok(i32::from_be_bytes([b[0], b[1], b[2], b[3]]))
    }

    fn utf8(&self, bytes: &[u8], what: &str) -> Result<String> {
        std::str::from_utf8(bytes)
            .map(str::to_owned)
            .map_err(|e| self.fail(&format!("invalid UTF-8 in {what} ({e})")))
    }

    /// `u8` length + UTF-8 bytes (`readPString`).
    pub(crate) fn pstring(&mut self, what: &str) -> Result<String> {
        let len = usize::from(self.u8(what)?);
        let bytes = self.take(len, what)?;
        self.utf8(bytes, what)
    }

    /// `u16` length + UTF-8 bytes (`readUTF8`).
    pub(crate) fn utf8_string(&mut self, what: &str) -> Result<String> {
        let len = usize::from(self.u16(what)?);
        let bytes = self.take(len, what)?;
        self.utf8(bytes, what)
    }

    /// Fails when bytes remain; the native loaders never skip trailing data.
    pub(crate) fn finish(self) -> Result<()> {
        match self.bytes.len() - self.pos {
            0 => Ok(()),
            n => Err(self.fail(&format!("{n} trailing bytes"))),
        }
    }
}

fn to_json<T: Serialize>(format: &'static str, parsed: Result<T>) -> Result<Value> {
    serde_json::to_value(parsed?).map_err(|e| Error::decode(format, e.to_string()))
}

/// Structured view of an entry for kinds with a decoder; `None` otherwise.
pub fn decode(kind: Kind, bytes: &[u8]) -> Option<Result<Value>> {
    match kind {
        Kind::StringTable => Some(to_json("string table", strings::parse(bytes))),
        Kind::Atlas => Some(to_json("atlas", atlas::parse(bytes))),
        Kind::Animation => Some(to_json("animation", anim::parse(bytes))),
        _ => None,
    }
}
