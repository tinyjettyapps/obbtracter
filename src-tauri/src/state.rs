use std::sync::{Arc, Mutex, RwLock};

use obb_assets::convert::WebAsset;
use obb_assets::source::Source;

/// The open source plus the last converted asset, so repeated Range requests
/// for one audio file transcode it once.
#[derive(Default)]
pub struct AppState {
    pub source: RwLock<Option<Arc<dyn Source>>>,
    pub last_asset: Mutex<Option<(String, Arc<WebAsset>)>>,
}

impl AppState {
    pub fn current(&self) -> Result<Arc<dyn Source>, String> {
        self.source
            .read()
            .map_err(|e| e.to_string())?
            .clone()
            .ok_or_else(|| "no source open".to_string())
    }

    pub fn replace(&self, source: Arc<dyn Source>) -> Result<(), String> {
        *self.source.write().map_err(|e| e.to_string())? = Some(source);
        *self.last_asset.lock().map_err(|e| e.to_string())? = None;
        Ok(())
    }
}
