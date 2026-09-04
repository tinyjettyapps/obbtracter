use std::collections::HashMap;
use std::fs::File;
use std::path::Path;

use sevenz_rust2::{ArchiveReader, Password};

use super::{Source, finish, is_skipped, normalize};
use crate::sniff::{self, HEAD_LEN};
use crate::{EntryMeta, Error, Result, SourceFormat, SourceSummary};

/// 7z source. 7z solid blocks cannot be random-accessed, so everything is
/// decompressed into memory when the archive is opened.
pub struct SevenZipSource {
    summary: SourceSummary,
    entries: Vec<EntryMeta>,
    data: HashMap<String, Vec<u8>>,
}

impl SevenZipSource {
    pub fn open(path: &Path) -> Result<Self> {
        let mut reader =
            ArchiveReader::new(File::open(path)?, Password::empty()).map_err(archive_error)?;
        let mut entries = Vec::new();
        let mut data = HashMap::new();
        reader
            .for_each_entries(|entry, stream| {
                let name = normalize(entry.name());
                if entry.is_directory() || name.is_empty() || is_skipped(&name) {
                    return Ok(true);
                }
                let mut bytes = Vec::with_capacity(entry.size() as usize);
                std::io::Read::read_to_end(stream, &mut bytes)?;
                let head = &bytes[..bytes.len().min(HEAD_LEN)];
                let kind = sniff::kind_of(&name, head);
                entries.push(EntryMeta {
                    path: name.clone(),
                    size: bytes.len() as u64,
                    kind,
                });
                data.insert(name, bytes);
                Ok(true)
            })
            .map_err(archive_error)?;
        let (summary, entries) = finish(path, SourceFormat::SevenZip, entries);
        Ok(Self {
            summary,
            entries,
            data,
        })
    }
}

impl Source for SevenZipSource {
    fn summary(&self) -> &SourceSummary {
        &self.summary
    }

    fn entries(&self) -> &[EntryMeta] {
        &self.entries
    }

    fn read(&self, path: &str) -> Result<Vec<u8>> {
        self.data
            .get(path)
            .cloned()
            .ok_or_else(|| Error::NotFound(path.to_string()))
    }
}

fn archive_error(error: sevenz_rust2::Error) -> Error {
    Error::Archive(error.to_string())
}
