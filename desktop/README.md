# Ujiin Guru (Aplikasi Desktop)

Aplikasi ringan untuk **guru dan admin** Ujiin, ditulis dengan Rust ([egui](https://github.com/emilk/egui)).

- **Windows:** satu file `.exe` (sekitar 5 MB). Tidak perlu instal.
- **Linux:** satu file program (sekitar 9 MB) di dalam `.tar.gz`.
- Ikonnya logo buku teal Ujiin.

## Cara pakai

1. Unduh `UjiinGuru.exe` (Windows) atau `UjiinGuru-linux-x86_64.tar.gz` (Linux) dari halaman depan website atau GitHub Releases.
2. Jalankan.
3. Isi **alamat server Ujiin**, **username**, dan **password** akun guru atau admin.

### Linux

```
tar xzf UjiinGuru-linux-x86_64.tar.gz && ./ujiin-guru/ujiin-guru
```

Agar muncul di menu aplikasi: salin `ujiin-guru.desktop` ke `~/.local/share/applications/`, program ke `~/.local/bin/`, dan `ujiin-guru.png` ke `~/.local/share/icons/`.

Butuh X11 atau Wayland dengan OpenGL (Mesa), dan layanan notifikasi desktop untuk peringatan pengawas (GNOME dan KDE sudah punya).

## Apa saja yang bisa dilakukan

### Guru dan admin
- **Beranda** dan **Monitoring ujian:** status siswa, pelanggaran, tambah waktu, kirim pengumuman, buat token, reset sesi, dan notifikasi desktop.
- **Bebaskan login:** untuk siswa yang terdeteksi login ganda (ada tanda "Login ganda terdeteksi").
- **Berita Acara & Absen:** tombolnya membuka halaman web di browser.
- **Penilaian dan rekap:** simpan ke Excel atau CSV.
- **Soal Saya dan editor soal** untuk semua jenis soal (pilihan ganda, PG kompleks, benar-salah, menjodohkan, esai), termasuk teks tebal, miring, garis bawah, dan unggah gambar ke Cloudinary (tombol atau seret-lepas).
- **Impor soal dari Excel** (templat 5 lembar) dan **konversi soal dari Word (.docx)**. Ada pratinjau, lalu impor atau simpan jadi Excel.
- **Indikator total bobot** soal (maksimal 100) dan **koreksi esai**.

### Khusus admin
- Form jadwal ujian, mapel dan guru pengampu per kelas.
- Impor siswa dan pengguna dari Excel (ada unduhan templat).
- **Hapus hasil siswa** per jadwal (menu **Lainnya** di tab Jadwal).
- Tombol **Berita Acara & Absen** (template, dibuka di web).
- Kenaikan kelas dan kelulusan, siswa, kelas, jenis ujian, agama, tahun ajaran, pengguna, dan arsip CSV.

Data tersimpan di komputer, jadi daftar tetap terlihat saat internet putus (mode offline, hanya bisa dibaca).

### Yang tetap dikerjakan di web
Berita acara, daftar hadir (tanda tangan siswa), dan kartu QR siswa dibuat di web karena PDF dan tanda tangan diproses di browser. Aplikasi desktop hanya membukanya.

### Hak akses
Sama dengan web:
- Hanya **guru** yang membuat atau mengubah soal, mengoreksi esai, dan mengimpor soal.
- Hanya **admin** yang membuat jadwal, mapel, impor siswa dan pengguna, dan kenaikan kelas.

## Cara pakai per peran

- **Guru:** buka **Soal Saya** untuk membuat atau mengimpor soal. Buka **Penilaian** untuk memeriksa esai, lalu simpan rekap nilai ke Excel.
- **Guru Pengawas:** buka **Monitoring**, buat token, pantau siswa. Pakai **Tambah waktu**, **Reset sesi**, atau **Bebaskan login** bila perlu. Klik **Berita Acara & Absen** untuk lanjut di browser.
- **Admin:** atur jadwal, mapel, siswa, dan kenaikan kelas dari tab yang sesuai. Template berita acara diunggah lewat tombol **Berita Acara & Absen**.

## Catatan

- Editor teks memakai tombol tag dengan pratinjau (bukan WYSIWYG). Gambar tampil sebagai `[gambar]` di editor.
- Dialog pilih file memakai dialog asli Windows. Di Linux lewat xdg-desktop-portal (GNOME dan KDE sudah punya). Kalau tidak ada, pakai seret-lepas.
- Unggah gambar butuh Cloudinary aktif di server.
- Cache offline ada di `~/.cache` dan alamat server terakhir di `~/.config` (Linux).

## Membuat aplikasinya

**Lewat GitHub Actions:** buka **Actions**, pilih **Build Aplikasi Windows Guru** atau **Build Aplikasi Linux Guru**, klik **Run workflow**.

- `server_url`: alamat server agar terisi otomatis di aplikasi.
- `release_tag`: misalnya `v1.0.0`, untuk menerbitkan ke Releases.

Jalankan ketiga workflow (APK, Windows, Linux) dengan `release_tag` yang sama agar tombol unduh di website selalu menemukan semua file.

**Lokal:** `cd desktop && cargo build --release` (Windows), atau `cargo test` (semua sistem).

## Cara kerja (untuk pengembang)

Login memakai sesi yang sama dengan web (cookie). Data dibaca dari `/api/v1/*` dan aksi dikirim ke `/api/v1/rpc`. Daftar aksi dibatasi, dan setiap aksi tetap memeriksa peran dan kepemilikan di server. `tools/mock_server.py` adalah server tiruan untuk uji otomatis tanpa database.

## Lisensi

MIT. Lihat [LICENSE](../LICENSE).

Font logo: JetBrains Mono ExtraBold (SIL OFL 1.1, lihat `assets/OFL-JetBrainsMono.txt`).
