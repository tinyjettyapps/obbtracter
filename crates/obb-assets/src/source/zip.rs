use std::collections::HashMap;
use std::fs::File;
use std::io::Read;
use std::path::Path;
use std::sync::Mutex;

use zip::ZipArchive;

use super::{Source, finish, is_skipped, normalize};
use crate::sniff::{self, HEAD_LEN};
use crate::{EntryMeta, Error, Result, SourceFormat, SourceSummary};

/// Zip/OBB/APK source. Reads lock the archive; the OBB is stored (no compression)
/// so each read is one seek plus one copy.
pub struct ZipSource {
    summary: SourceSummary,
    entries: Vec<EntryMeta>,
    index: HashMap<String, usize>,
    archive: Mutex<ZipArchive<File>>,
}

impl ZipSource {
    pub fn open(path: &Path) -> Result<Self> {
        let mut archive = ZipArchive::new(File::open(path)?).map_err(archive_error)?;
        let mut entries = Vec::with_capacity(archive.len());
        let mut index = HashMap::with_capacity(archive.len());
        let mut head = Vec::with_capacity(HEAD_LEN);
        for position in 0..archive.len() {
            let entry = match archive.by_index(position) {
                Ok(entry) => entry,
                Err(_) => continue,
            };
            let name = match entry.name() {
                Ok(name) => normalize(&name),
                Err(_) => normalize(&String::from_utf8_lossy(entry.name_raw())),
            };
            if entry.is_dir() || name.is_empty() || is_skipped(&name) {
                continue;
            }
            let size = entry.size();
            head.clear();
            // A failed head read (e.g. a corrupt stream) leaves a short head; sniff falls back to the extension.
            let _ = entry.take(HEAD_LEN as u64).read_to_end(&mut head);
            let kind = sniff::kind_of(&name, &head);
            index.insert(name.clone(), position);
            entries.push(EntryMeta {
                path: name,
                size,
                kind,
            });
        }
        let (summary, entries) = finish(path, SourceFormat::Zip, entries);
        Ok(Self {
            summary,
            entries,
            index,
            archive: Mutex::new(archive),
        })
    }
}

impl Source for ZipSource {
    fn summary(&self) -> &SourceSummary {
        &self.summary
    }

    fn entries(&self) -> &[EntryMeta] {
        &self.entries
    }

    fn read(&self, path: &str) -> Result<Vec<u8>> {
        let position = *self
            .index
            .get(path)
            .ok_or_else(|| Error::NotFound(path.to_string()))?;
        let mut archive = self
            .archive
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner());
        let mut entry = archive.by_index(position).map_err(archive_error)?;
        let mut bytes = Vec::with_capacity(entry.size() as usize);
        entry.read_to_end(&mut bytes)?;
        Ok(bytes)
    }
}

fn archive_error(error: zip::result::ZipError) -> Error {
    Error::Archive(error.to_string())
}

#[cfg(test)]
mod tests {
    use std::io::Write;

    use zip::ZipWriter;
    use zip::write::SimpleFileOptions;

    use crate::Kind;
    use crate::source::open;

    #[test]
    fn indexes_files_sorted_and_reads_back() {
        let root = tempfile::tempdir().expect("tempdir");
        let path = root.path().join("sample.obb");
        let mut writer = ZipWriter::new(std::fs::File::create(&path).unwrap());
        let options = SimpleFileOptions::default();
        writer.add_directory("assets/", options).unwrap();
        for (name, body) in [
            ("assets/z.tif", &b"II*\0rest"[..]),
            ("assets/a.dta", &[0xFF, 0xF9, 0x50, 0xA0][..]),
            ("__MACOSX/assets/._a.dta", b"junk"),
            ("assets/.DS_Store", b"junk"),
        ] {
            writer.start_file(name, options).unwrap();
            writer.write_all(body).unwrap();
        }
        writer.finish().unwrap();

        let source = open(&path).unwrap();
        let listed: Vec<_> = source
            .entries()
            .iter()
            .map(|e| (e.path.as_str(), e.kind, e.size))
            .collect();
        assert_eq!(
            listed,
            [
                ("assets/a.dta", Kind::Aac, 4),
                ("assets/z.tif", Kind::Tiff, 8)
            ]
        );
        assert_eq!(source.read("assets/z.tif").unwrap(), b"II*\0rest");
        assert!(source.read("missing").is_err());
    }
}
