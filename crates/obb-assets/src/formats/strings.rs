//! `text__<lang>.bin` string tables, read by `sdrx::TextManager::loadTextToMap`
//! (libApplication.so @ 0xb1372c; file name built in `loadText` @ 0xb138c0 as
//! `"text__" + lang + ext`).
//!
//! ```text
//! u16        entry count
//! entry*     u16 key length,   key bytes   (UTF-8)
//!            u16 value length, value bytes (UTF-8)
//! ```
//!
//! All integers are big-endian; the file ends exactly after the last entry.
//! Text is UTF-8 (`readUTF8` @ 0x8452fc decodes it); fr/es/pt accents are plain
//! UTF-8 sequences, not UTF-16 or Latin-1.
use serde::Serialize;

use super::Reader;
use crate::Result;

const FORMAT: &str = "string table";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StringEntry {
    pub key: String,
    pub value: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StringTable {
    pub entries: Vec<StringEntry>,
}

/// Parses a `text__*.bin` string table; fails on truncation, bad UTF-8 or trailing bytes.
pub fn parse(bytes: &[u8]) -> Result<StringTable> {
    let mut reader = Reader::new(FORMAT, bytes);
    let count = reader.u16("entry count")?;
    let mut entries = Vec::with_capacity(usize::from(count).min(bytes.len() / 4));
    for _ in 0..count {
        let key = reader.utf8_string("key")?;
        let value = reader.utf8_string("value")?;
        entries.push(StringEntry { key, value });
    }
    reader.finish()?;
    Ok(StringTable { entries })
}
