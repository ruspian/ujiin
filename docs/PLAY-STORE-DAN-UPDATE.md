# Update aplikasi Android dan Play Store

## Yang update otomatis dan yang tidak
Aplikasi hanyalah WebView ke website Ujiin. Perubahan di website (fitur baru, perbaikan soal, tampilan)
langsung terlihat di HP siswa tanpa memasang apa pun. APK baru hanya perlu bila kode Android berubah
(kunci layar, kamera QR, dsb.).

## Cara HP siswa tahu ada versi baru
Portal siswa memeriksa `/api/app-update`. Bila nomor versi di server lebih besar dari versi terpasang,
muncul pita **Versi baru aplikasi tersedia** dengan tombol **Perbarui** (tidak muncul saat ujian).
Isi environment server (Vercel) setiap selesai merilis:

| Variabel | Isi |
|---|---|
| `APK_LATEST_VERSION_CODE` | nomor yang tertulis di ringkasan workflow *Build APK Ujiin* (= nomor run) |
| `APK_DOWNLOAD_URL` | opsional; bawaannya sudah link rilis terbaru GitHub (sama dengan tombol unduh di landing page) |
| `PLAY_STORE_URL` | link Play Store, bila sudah terbit |

HP yang terpasang dari Play Store dibawa ke Play Store, yang lain ke link APK.
Untuk pembaruan APK, tanda tangan harus sama dengan versi terpasang (keystore tetap, lihat `android/README.md`).
Pembaruan sepenuhnya otomatis tanpa tombol hanya terjadi lewat Play Store (Play otomatis memperbarui di latar belakang).

## Menerbitkan ke Play Store
1. Daftar **Google Play Console** (biaya sekali bayar US$25). Akun perorangan baru wajib uji tertutup
   (12 penguji selama 14 hari) sebelum bisa produksi; akun organisasi (sekolah/yayasan, perlu nomor D-U-N-S) tidak.
2. Buat keystore tetap dan isi secrets GitHub (`KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`).
   Keystore ini menjadi **upload key**; aktifkan *Play App Signing* saat membuat aplikasi.
3. Jalankan workflow **Build APK Ujiin**. Unduh artifact **ujiin-aab** (file `.aab`) dan unggah di Play Console
   (Testing → Internal testing dulu, lalu Production).
4. Lengkapi isian Play Console:
   - Kebijakan privasi (halaman publik di website; data yang diproses: nama, NISN, jawaban ujian, tanda tangan absen).
   - Data safety: data akun dan jawaban dikirim ke server sekolah, dienkripsi saat transit.
   - Content rating, target audiens (jika siswa di bawah 13 tahun ada aturan tambahan Families), kategori Pendidikan.
   - Deklarasi izin sensitif: *Akses Jangan Ganggu* dan kamera (scan QR). Jelaskan kegunaannya untuk ujian.
   - Akun uji untuk reviewer (satu NISN + password siswa demo) dan jadwal ujian demo, karena aplikasi tidak bisa dipakai tanpa login.
5. Setelah terbit, isi `PLAY_STORE_URL` di server.

## Target API
Play mewajibkan **target API 36 (Android 16)** untuk aplikasi baru dan pembaruan (batas 31 Agustus 2026).
Build ini sudah memakai `targetSdk 36`. Perubahan perilakunya yang perlu dites di HP/tablet nyata sebelum rilis:
- tampilan edge-to-edge (konten tidak boleh tertutup status bar/keyboard; sudah diberi jarak di `MainActivity`),
- tablet layar lebar tidak bisa lagi menolak split-screen (deteksi split-screen yang sudah ada tetap mencatat pelanggaran),
- kunci layar, Jangan Ganggu, dan scan QR di Android 14/15/16.

## Risiko kebijakan Play
Aplikasi mengunci layar, mengubah mode Jangan Ganggu, dan melarang screenshot. Itu wajar untuk aplikasi ujian,
tetapi reviewer bisa menolak bila tujuannya tidak dijelaskan. Tulis jelas di deskripsi: aplikasi ujian sekolah
yang hanya bisa dipakai siswa terdaftar.
