mod commands;
mod protocol;
mod state;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(state::AppState::default())
        .register_asynchronous_uri_scheme_protocol(protocol::SCHEME, protocol::handle)
        .invoke_handler(tauri::generate_handler![
            commands::open_source,
            commands::launch,
            commands::list_entries,
            commands::read_text,
            commands::read_head,
            commands::decode_entry,
            commands::extract,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
