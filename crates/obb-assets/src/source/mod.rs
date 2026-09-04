//! Read-only entry sources. Every source indexes all entries (with their
//! [`Kind`](crate::Kind)) when opened.
mod dir;
mod seven_zip;
mod zip;

use std::fs::File;
use std::io::Read;
use std::path::Path;

use crate::{EntryMeta, Error, Result, SourceFormat, SourceSummary};

pub trait Source: Send + Sync {
    fn summary(&self) -> &SourceSummary;
    fn entries(&self) -> &[EntryMeta];
    /// Whole entry bytes, exactly as stored (decompressed by the container only).
    fn read(&self, path: &str) -> Result<Vec<u8>>;
}

const ZIP_MAGIC: [&[u8]; 2] = [b"PK\x03\x04", b"PK\x05\x06"];
const SEVEN_ZIP_MAGIC: &[u8] = b"7z\xBC\xAF\x27\x1C";

/// Open a zip/OBB/APK, a 7z archive or a directory, chosen by inspecting the path.
pub fn open(path: &Path) -> Result<Box<dyn Source>> {
    if path.is_dir() {
        return Ok(Box::new(dir::DirSource::open(path)?));
    }
    let mut magic = Vec::with_capacity(SEVEN_ZIP_MAGIC.len());
    File::open(path)?
        .take(SEVEN_ZIP_MAGIC.len() as u64)
        .read_to_end(&mut magic)?;
    match magic.as_slice() {
        m if ZIP_MAGIC.iter().any(|zip_magic| m.starts_with(zip_magic)) => {
            Ok(Box::new(zip::ZipSource::open(path)?))
        }
        m if m.starts_with(SEVEN_ZIP_MAGIC) => Ok(Box::new(seven_zip::SevenZipSource::open(path)?)),
        _ => Err(Error::Unsupported(format!(
            "{}: not a zip, 7z or directory",
            path.display()
        ))),
    }
}

/// Entries never shown: macOS resource forks and Finder metadata.
fn is_skipped(path: &str) -> bool {
    path.split('/').any(|part| part == "__MACOSX") || path.rsplit('/').next() == Some(".DS_Store")
}

/// Archive-internal name to the `/`-separated, slash-trimmed form of [`EntryMeta::path`].
fn normalize(name: &str) -> String {
    name.replace('\\', "/").trim_start_matches('/').to_string()
}

/// Sort by path and assemble the summary every source reports.
fn finish(
    path: &Path,
    format: SourceFormat,
    mut entries: Vec<EntryMeta>,
) -> (SourceSummary, Vec<EntryMeta>) {
    entries.sort_by(|a, b| a.path.cmp(&b.path));
    let name = path.file_name().map_or_else(
        || path.display().to_string(),
        |name| name.to_string_lossy().into_owned(),
    );
    let summary = SourceSummary {
        name,
        path: path.display().to_string(),
        format,
        entries: entries.len(),
        total_size: entries.iter().map(|entry| entry.size).sum(),
    };
    (summary, entries)
}
