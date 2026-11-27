use lpmkit::core::io::lpm_to_pnml;
use lpmkit::discover::{discover, Algorithm};
use lpmkit::process_mining::{EventLog, Importable};
use std::fs;
use std::io::Read;
use std::path::Path;
use tauri_plugin_dialog::{DialogExt, FilePath};
use zip::ZipArchive;

#[tauri::command]
fn pick_files(app: tauri::AppHandle, extensions: Vec<String>) -> Vec<String> {
    let ext_refs: Vec<&str> = extensions.iter().map(|s| s.as_str()).collect();
    app.dialog()
        .file()
        .add_filter("Process Mining Files", &ext_refs)
        .blocking_pick_files()
        .unwrap_or_default()
        .into_iter()
        .filter_map(|fp| {
            if let FilePath::Path(path) = fp {
                Some(path.to_string_lossy().to_string())
            } else {
                None
            }
        })
        .collect()
}

#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    let content = fs::read_to_string(Path::new(&path)).map_err(|e| e.to_string())?;
    Ok(content)
}

#[derive(serde::Serialize)]
struct PnmlFileEntry {
    name: String,
    content: String,
}

#[tauri::command]
fn read_zip_pnmls(path: String) -> Result<Vec<PnmlFileEntry>, String> {
    let file = fs::File::open(Path::new(&path)).map_err(|e| e.to_string())?;
    let mut archive = ZipArchive::new(file).map_err(|e| e.to_string())?;

    let mut entries = Vec::new();
    for i in 0..archive.len() {
        let mut entry = archive.by_index(i).map_err(|e| e.to_string())?;
        if entry.is_dir() {
            continue;
        }
        let entry_name = entry.name().to_string();
        if !entry_name.to_lowercase().ends_with(".pnml") {
            continue;
        }
        let name = Path::new(&entry_name)
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or(entry_name.clone());
        let mut content = String::new();
        entry
            .read_to_string(&mut content)
            .map_err(|e| e.to_string())?;
        entries.push(PnmlFileEntry { name, content });
    }
    Ok(entries)
}

/// Discover patterns in the event log at `path` with the algorithm of this
/// short name (`lpmd`, `bpm`, `lpmdbcp` or `lsw`), best first, each as a PNML
/// document named after its LPM, `<name>.pnml`, like the entries of `read_zip_pnmls`.
///
/// Discovery can take long, so it runs on a blocking thread, not the one
/// serving commands.
#[tauri::command]
async fn discover_patterns(path: String, algorithm: String) -> Result<Vec<PnmlFileEntry>, String> {
    let algorithm = Algorithm::from_short_name(&algorithm)
        .ok_or_else(|| format!("unknown discovery algorithm `{algorithm}`"))?;
    tauri::async_runtime::spawn_blocking(move || {
        let log = EventLog::import_from_path(&path).map_err(|e| e.to_string())?;
        discover(&log, algorithm)
            .map_err(|e| e.to_string())?
            .iter()
            .map(|lpm| {
                Ok(PnmlFileEntry {
                    name: format!("{}.pnml", lpm.name),
                    content: lpm_to_pnml(lpm).map_err(|e| e.to_string())?,
                })
            })
            .collect()
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            pick_files,
            read_file,
            read_zip_pnmls,
            discover_patterns
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A tiny XES log, one trace per word, one event per letter.
    fn write_log(words: &[&str]) -> std::path::PathBuf {
        let traces: String = words
            .iter()
            .map(|w| {
                let events: String = w
                    .chars()
                    .map(|c| format!(r#"<event><string key="concept:name" value="{c}"/></event>"#))
                    .collect();
                format!("<trace>{events}</trace>")
            })
            .collect();
        let path = std::env::temp_dir().join(format!("pal-discover-{}.xes", std::process::id()));
        fs::write(
            &path,
            format!(r#"<?xml version="1.0" encoding="UTF-8"?><log>{traces}</log>"#),
        )
        .unwrap();
        path
    }

    #[test]
    fn discovers_patterns_as_named_pnml_documents() {
        let path = write_log(&["abcd", "acbd", "abce", "acbe", "xabcy", "xacby"]);
        let entries = tauri::async_runtime::block_on(discover_patterns(
            path.to_string_lossy().into_owned(),
            "bpm".to_owned(),
        ))
        .unwrap();
        fs::remove_file(&path).unwrap();

        assert!(!entries.is_empty());
        assert_eq!(entries[0].name, "LPMs-net_0.pnml");
        assert!(entries.iter().all(|e| e.content.starts_with("<pnml>")));
    }

    #[test]
    fn rejects_an_unknown_algorithm() {
        let result = tauri::async_runtime::block_on(discover_patterns(
            "unused.xes".to_owned(),
            "nope".to_owned(),
        ));
        assert_eq!(
            result.err().as_deref(),
            Some("unknown discovery algorithm `nope`")
        );
    }
}
