use std::collections::HashMap;
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};

use walkdir::WalkDir;

use super::{Source, finish, is_skipped};
use crate::sniff::{self, HEAD_LEN};
use crate::{EntryMeta, Error, Result, SourceFormat, SourceSummary};

/// Directory source: every regular file below the root, recursively.
pub struct DirSource {
    summary: SourceSummary,
    entries: Vec<EntryMeta>,
    files: HashMap<String, PathBuf>,
}

impl DirSource {
    pub fn open(root: &Path) -> Result<Self> {
        let mut entries = Vec::new();
        let mut files = HashMap::new();
        for walked in WalkDir::new(root).follow_links(true) {
            let walked = walked.map_err(|error| Error::Io(error.into()))?;
            if !walked.file_type().is_file() {
                continue;
            }
            let Ok(relative) = walked.path().strip_prefix(root) else {
                continue;
            };
            let name = relative
                .components()
                .map(|part| part.as_os_str().to_string_lossy())
                .collect::<Vec<_>>()
                .join("/");
            if is_skipped(&name) {
                continue;
            }
            let size = walked
                .metadata()
                .map_err(|error| Error::Io(error.into()))?
                .len();
            let mut head = Vec::with_capacity(HEAD_LEN);
            File::open(walked.path())?
                .take(HEAD_LEN as u64)
                .read_to_end(&mut head)?;
            let kind = sniff::kind_of(&name, &head);
            files.insert(name.clone(), walked.into_path());
            entries.push(EntryMeta {
                path: name,
                size,
                kind,
            });
        }
        let (summary, entries) = finish(root, SourceFormat::Dir, entries);
        Ok(Self {
            summary,
            entries,
            files,
        })
    }
}

impl Source for DirSource {
    fn summary(&self) -> &SourceSummary {
        &self.summary
    }

    fn entries(&self) -> &[EntryMeta] {
        &self.entries
    }

    fn read(&self, path: &str) -> Result<Vec<u8>> {
        let file = self
            .files
            .get(path)
            .ok_or_else(|| Error::NotFound(path.to_string()))?;
        Ok(std::fs::read(file)?)
    }
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::*;
    use crate::Kind;

    #[test]
    fn walks_recursively_sorted_and_skips_junk() {
        let root = tempfile::tempdir().expect("tempdir");
        let base = root.path();
        fs::create_dir_all(base.join("b/deep")).unwrap();
        fs::create_dir_all(base.join("__MACOSX/b")).unwrap();
        fs::create_dir_all(base.join("empty")).unwrap();
        fs::write(base.join("z.png"), b"\x89PNG\r\n\x1a\n....").unwrap();
        fs::write(base.join("b/deep/a.caf"), b"OggS\0\x02").unwrap();
        fs::write(base.join("b/text__en.bin"), [0, 2, 0, 9]).unwrap();
        fs::write(base.join(".DS_Store"), b"junk").unwrap();
        fs::write(base.join("b/.DS_Store"), b"junk").unwrap();
        fs::write(base.join("__MACOSX/b/._x"), b"junk").unwrap();

        let source = crate::source::open(base).unwrap();
        let listed: Vec<(&str, Kind)> = source
            .entries()
            .iter()
            .map(|e| (e.path.as_str(), e.kind))
            .collect();
        assert_eq!(
            listed,
            [
                ("b/deep/a.caf", Kind::Ogg),
                ("b/text__en.bin", Kind::StringTable),
                ("z.png", Kind::Png),
            ]
        );
        assert_eq!(source.summary().format, SourceFormat::Dir);
        assert_eq!(source.summary().entries, 3);
        assert_eq!(source.read("b/deep/a.caf").unwrap(), b"OggS\0\x02");
        assert!(matches!(
            source.read("../etc/passwd"),
            Err(Error::NotFound(_))
        ));
    }
}
