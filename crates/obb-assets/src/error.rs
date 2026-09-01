use thiserror::Error;

#[derive(Debug, Error)]
pub enum Error {
    #[error("io: {0}")]
    Io(#[from] std::io::Error),
    #[error("entry not found: {0}")]
    NotFound(String),
    #[error("unsupported source: {0}")]
    Unsupported(String),
    #[error("archive: {0}")]
    Archive(String),
    #[error("decode {format}: {message}")]
    Decode {
        format: &'static str,
        message: String,
    },
}

pub type Result<T> = std::result::Result<T, Error>;

impl Error {
    pub fn decode(format: &'static str, message: impl Into<String>) -> Self {
        Self::Decode {
            format,
            message: message.into(),
        }
    }
}
