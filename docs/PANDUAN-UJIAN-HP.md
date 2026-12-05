# Panduan Ujian di HP (Aplikasi Ujiin Siswa)

## Untuk siswa - sebelum ujian

1. Pasang aplikasi **Ujiin Siswa** (file APK dari guru), buka, login dengan NISN.
2. Isi baterai minimal 50% dan sambungkan ke jaringan yang stabil.
3. Tutup semua aplikasi lain. Jangan menjalankan perekam layar.
4. Saat masuk ruang ujian, aplikasi meminta dua hal. **Keduanya wajib**, soal baru tampil setelah selesai:
   - **Izin Jangan Ganggu**: tekan tombolnya, nyalakan **Ujiin** di daftar, tekan Back untuk kembali. Selama ujian semua notifikasi (WhatsApp, SMS, telepon) disenyapkan. Setelah ujian, pengaturan HP dikembalikan seperti semula.
   - **Kunci layar**: tekan **Mulai / Mengerti** pada jendela yang muncul.

## Aturan selama ujian

- Dicatat sebagai **pelanggaran**: melepas kunci layar, menekan Home, membuka notifikasi/aplikasi lain, mengubah pengaturan Jangan Ganggu, split-screen, screenshot.
- **Pelanggaran ke-3 otomatis mengeluarkan siswa dari ujian.**
- Bila sinyal putus, tetap kerjakan. Jawaban tersimpan di HP dan dikirim otomatis begitu sinyal kembali. Jangan tutup aplikasi.
- Bila HP error atau aplikasi tertutup sendiri, angkat tangan dan lapor pengawas. Jangan melepas kunci sendiri.

## Untuk pengawas / guru

- Buka **Guru > Monitoring > pilih ujian**. Siswa yang butuh perhatian ada di paling atas: **Terputus** (tidak ada kabar > 45 detik), lalu **Dikeluarkan**, lalu yang punya **pelanggaran**.
- Kartu **Terputus** menunjukkan jumlah siswa yang sedang kehilangan sinyal. Tegur secara langsung bila sinyalnya putus berulang kali.
- **Reset Sesi** dipakai bila siswa error atau keluar sendiri; pastikan penyebabnya jelas sebelum mengulang.
- Aplikasi **tidak bisa mencegah** siswa memakai HP/perangkat kedua di luar HP ujiannya. Pengawas tetap berkeliling, minta HP lain dikumpulkan di depan kelas selama ujian.
- Sebelum hari ujian: pastikan semua siswa sudah mencoba masuk ruang ujian contoh sekali, supaya izin Jangan Ganggu sudah diberikan.

## Jika siswa tidak bisa memberi izin Jangan Ganggu

Beberapa HP menyembunyikan menunya. Jalur manual: **Pengaturan > Notifikasi > Akses Jangan Ganggu (Do Not Disturb access) > Ujiin > Izinkan**. Pada HP yang tidak punya menu ini, ujian tidak bisa dimulai di aplikasi; arahkan siswa memakai HP temannya yang kompatibel di bawah pengawasan.

## Jika APK gagal dipasang ("Aplikasi tidak terpasang", "Diblokir", atau terus dipindai)

Penyebab paling umum bukan kerusakan APK, melainkan pemindai keamanan bawaan HP atau toko aplikasinya (Google Play Protect, Xiaomi GetApps / Keamanan, Oppo/Realme App Market, Vivo i Manager, Samsung Auto Blocker). APK dari luar toko memang dicurigai karena belum dikenal. Aplikasi Ujiin sendiri tidak bisa melewati pemindai ini.

Urutan penanganan:
1. Pasang dari berkas `.apk` yang diunduh langsung (jangan lewat aplikasi pengelola berkas pihak ketiga). Izinkan "Pasang aplikasi tidak dikenal" untuk Chrome atau aplikasi yang dipakai membuka berkas.
2. Jika muncul peringatan Play Protect: ketuk **Detail**, lalu **Tetap instal**.
3. Jika HP terus "memindai" atau menolak: matikan sementara pemindai toko aplikasi HP itu.
   - Xiaomi/Redmi/POCO: GetApps > Profil > Pengaturan > matikan *Pemindaian keamanan* / *Verifikasi instal*; dan Keamanan > Pengaturan > matikan *Pemindaian instal*.
   - Oppo/Realme: App Market > Saya > Pengaturan > matikan *Pindai keamanan saat instal*.
   - Vivo/iQOO: i Manager atau App Store > Pengaturan > matikan *Pemeriksaan keamanan instal*.
   - Samsung: Pengaturan > Keamanan > Auto Blocker > matikan (sementara).
   - Semua HP: Play Store > ikon profil > Play Protect > Pengaturan > matikan *Pindai aplikasi dengan Play Protect*.
4. Pasang ulang. Setelah berhasil, pemindai boleh dinyalakan lagi.
5. Pesan "Aplikasi tidak terpasang" saat memperbarui: hapus versi lama dulu (Setelan > Aplikasi > Ujiin Siswa > Copot), lalu pasang versi baru. Ini terjadi bila tanda tangan APK lama berbeda (lihat di bawah).

Nama menu bisa berbeda tiap merek dan versi Android.

### Tanda tangan tetap (untuk admin yang membuild APK)

Tanpa keystore, setiap build di GitHub Actions memakai kunci acak baru. Akibatnya APK baru tidak bisa menimpa APK lama dan lebih sering ditolak pemindai. Cukup dibuat sekali:

1. Di komputer yang punya Java: `keytool -genkeypair -v -keystore ujiin.jks -alias ujiin -keyalg RSA -keysize 2048 -validity 10000`
2. Ubah ke base64: `base64 -w0 ujiin.jks` (Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("ujiin.jks"))`)
3. GitHub repo > Settings > Secrets and variables > Actions, buat 4 secret: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` (ujiin), `KEY_PASSWORD`.
4. Simpan berkas `ujiin.jks` dan kata sandinya di tempat aman. Jika hilang, APK berikutnya tidak bisa menimpa yang lama.

Versi aplikasi (versionCode) sekarang otomatis naik tiap build, jadi update APK bisa menimpa versi lama selama tanda tangannya sama.
