//! Catatan saat aplikasi berhenti tiba-tiba. Build rilis memakai `panic = "abort"`
//! dan di Windows tanpa konsol, jadi tanpa ini jendela hilang begitu saja.

use std::io::Write;

fn log_path() -> Option<std::path::PathBuf> {
    let mut p = dirs::cache_dir()?;
    p.push("ujiin-guru");
    std::fs::create_dir_all(&p).ok()?;
    p.push("crash.log");
    Some(p)
}

fn tulis_log(info: &std::panic::PanicHookInfo) -> Option<std::path::PathBuf> {
    let path = log_path()?;
    let mut f = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
        .ok()?;
    let waktu = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let _ = writeln!(f, "[{waktu}] versi {} — {info}", env!("CARGO_PKG_VERSION"));
    Some(path)
}

/// Pasang sekali di awal `main`.
pub fn pasang() {
    std::panic::set_hook(Box::new(|info| {
        let path = tulis_log(info);
        let lokasi = path
            .map(|p| format!("\n\nRincian tersimpan di:\n{}", p.display()))
            .unwrap_or_default();
        rfd::MessageDialog::new()
            .set_level(rfd::MessageLevel::Error)
            .set_title("Ujiin Guru berhenti")
            .set_description(format!(
                "Aplikasi berhenti karena kesalahan. Buka lagi, data di server tetap aman.{lokasi}"
            ))
            .show();
    }));
}
