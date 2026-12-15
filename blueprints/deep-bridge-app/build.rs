fn resolve_bridge_app_key() -> Option<String> {
    if let Ok(val) = std::env::var("BRIDGE_APP_KEY") {
        let trimmed = val.trim().to_string();
        if !trimmed.is_empty() {
            return Some(trimmed);
        }
    }

    if let Ok(manifest_dir) = std::env::var("CARGO_MANIFEST_DIR") {
        let key_path = std::path::Path::new(&manifest_dir).join(".bridge-app-key");
        if let Ok(contents) = std::fs::read_to_string(key_path) {
            let trimmed = contents.trim().to_string();
            if !trimmed.is_empty() {
                return Some(trimmed);
            }
        }
    }

    None
}

fn main() {
    println!("cargo:rerun-if-env-changed=BRIDGE_APP_KEY");
    println!("cargo:rerun-if-env-changed=REQUIRE_BRIDGE_APP_KEY");
    println!("cargo:rerun-if-changed=.bridge-app-key");

    if let Some(key) = resolve_bridge_app_key() {
        println!("cargo:rustc-env=BRIDGE_APP_KEY={key}");
    } else if std::env::var("REQUIRE_BRIDGE_APP_KEY").as_deref() == Ok("1") {
        panic!("BRIDGE_APP_KEY is required for CI/release builds");
    }

    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&[
                "get_boot_config",
                "check_server_health",
                "navigate_to_console",
                "open_launcher",
                "open_external_url",
                "save_text_file",
                "proxy_ollama_request",
                "update_unread_badge",
                "get_cleanup_report",
                "cleanup_update_cache",
                "check_desktop_update",
                "install_desktop_update",
                "download_android_update",
            ]),
        ),
    )
    .expect("failed to run tauri build");
}
