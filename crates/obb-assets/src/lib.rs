//! Archive asset access with no UI dependency: open an OBB/APK/zip,
//! 7z or folder as a [`source::Source`], classify entries ([`sniff`]), convert
//! them to web-viewable bytes ([`convert`]) and decode Disney's own formats
//! ([`formats`]).
pub mod convert;
pub mod error;
pub mod formats;
pub mod model;
pub mod sniff;
pub mod source;

pub use error::{Error, Result};
pub use model::{EntryMeta, Kind, SourceFormat, SourceSummary};
