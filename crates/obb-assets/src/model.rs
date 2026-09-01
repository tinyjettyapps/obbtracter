//! Types shared with the frontend (mirrored in src/lib/api-types.ts).
use serde::Serialize;

/// What an entry really is, from magic bytes first and extension second.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum Kind {
    Png,
    Jpeg,
    Gif,
    Tiff,
    /// Ogg container (the OBB's `.caf` files are Ogg, not Apple CAF).
    Ogg,
    /// Raw ADTS AAC (the OBB's `.dta` files).
    Aac,
    Mp3,
    Wav,
    /// MPEG-4 audio (`ftyp` box).
    M4a,
    Json,
    /// Gzip whose payload is JSON (e.g. localization `*.json.gz`).
    JsonGz,
    Gzip,
    Xml,
    Text,
    /// `text__*.bin` key/value string table.
    StringTable,
    /// `.xic` sprite atlas description.
    Atlas,
    /// `.xnm` sprite animation.
    Animation,
    /// zlib-compressed KAPD container (`.mmf`/`.mma`/`.mmt` meshes, server files).
    Kapd,
    Font,
    Unknown,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EntryMeta {
    /// '/'-separated path inside the source, no leading slash.
    pub path: String,
    pub size: u64,
    pub kind: Kind,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum SourceFormat {
    Zip,
    SevenZip,
    Dir,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SourceSummary {
    pub name: String,
    pub path: String,
    pub format: SourceFormat,
    pub entries: usize,
    pub total_size: u64,
}
