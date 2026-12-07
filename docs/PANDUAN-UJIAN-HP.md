# Panduan Ujian di HP (Aplikasi Ujiin Siswa)

Panduan ini untuk siswa dan pengawas yang memakai aplikasi Android.

## Untuk siswa

### Sebelum ujian

1. Pasang aplikasi **Ujiin Siswa** (file APK dari guru atau dari tombol unduh di website), lalu buka.
2. Login dengan **NISN dan password**, atau klik **Masuk dengan QR kartu** lalu arahkan kamera ke QR di kartu ujianmu. Izinkan akses kamera bila diminta.
3. Isi baterai minimal 50% dan sambungkan ke jaringan yang stabil.
4. Tutup semua aplikasi lain. Jangan menyalakan perekam layar.

### Saat ujian dimulai

1. **Absen dulu.** Saat jadwal ujian dimulai, tombol **Absen Kehadiran** muncul di beranda. Scan QR dari pengawas, atau pilih ketik kode 6 karakter bila kamera bermasalah. Lalu tanda tangan di layar dan klik **Kirim**. Absen hanya bisa satu kali.
2. Masukkan **token** dari pengawas untuk masuk ruang ujian.
3. Aplikasi meminta dua hal. **Keduanya wajib**, soal baru tampil setelah selesai:
   - **Izin Jangan Ganggu:** tekan tombolnya, nyalakan **Ujiin** di daftar, lalu tekan Back untuk kembali. Selama ujian semua notifikasi (WhatsApp, SMS, telepon) disenyapkan. Setelah ujian, pengaturan HP kembali seperti semula.
   - **Kunci layar:** tekan **Mulai** atau **Mengerti** pada jendela yang muncul.

### Aturan selama ujian

- Dicatat sebagai **pelanggaran**: melepas kunci layar, menekan Home, membuka notifikasi atau aplikasi lain, mengubah pengaturan Jangan Ganggu, split-screen, dan screenshot.
- **Pelanggaran ke-3 otomatis mengeluarkanmu dari ujian.**
- Kalau sinyal putus, tetap kerjakan. Jawaban tersimpan di HP dan dikirim otomatis saat sinyal kembali. Jangan tutup aplikasi.
- Kalau HP error atau aplikasi tertutup sendiri, angkat tangan dan lapor pengawas. Jangan melepas kunci sendiri.
- Kalau muncul pesan bahwa akunmu sedang dipakai di perangkat lain, lapor pengawas. Satu akun hanya bisa dipakai di satu perangkat.

### Aplikasi versi baru

Kalau di beranda muncul pita **Versi baru aplikasi tersedia**, tekan **Perbarui** (di luar jam ujian) lalu ikuti pemasangannya.

## Untuk pengawas dan guru

### Sebelum hari ujian

- Pastikan semua siswa sudah mencoba masuk ruang ujian contoh sekali, supaya izin Jangan Ganggu sudah diberikan.
- Pastikan kartu ujian siswa sudah dicetak (QR ada di kartu). Kartu yang dicetak sebelum fitur QR ada harus dicetak ulang.
- Pastikan admin sudah mengaktifkan template berita acara dan daftar hadir.

### Selama ujian (menu Monitoring)

1. Buka **Guru, Monitoring**, lalu pilih ujian.
2. Siswa yang butuh perhatian ada di paling atas: **Terputus** (tidak ada kabar lebih dari 45 detik), **Dikeluarkan**, lalu yang punya **pelanggaran**.
3. Kartu **Terputus** menunjukkan jumlah siswa yang kehilangan sinyal. Tegur langsung bila sinyalnya sering putus.
4. **Login ganda terdeteksi:** klik **Bebaskan Login** bila siswa memang pindah perangkat.
5. **Reset Sesi:** dipakai bila siswa error atau keluar sendiri. Pastikan penyebabnya jelas sebelum mengulang.
6. **Tambah Waktu:** beri tambahan waktu untuk siswa tertentu atau semua yang sedang mengerjakan. Jadwal tetap tampil di Monitoring selama masih ada siswa yang memakai tambahan waktu.
7. Aplikasi **tidak bisa mencegah** siswa memakai HP kedua. Tetap berkeliling dan minta HP lain dikumpulkan di depan kelas.

### Absen dan berita acara

1. Klik **Berita Acara & Absen** pada jadwal.
2. Tampilkan **QR absen** ke siswa. Sebutkan **kode 6 karakter** untuk siswa yang kameranya bermasalah.
3. Pantau siswa yang sudah absen. Tanda tangan mereka masuk otomatis ke daftar hadir.
4. Kalau pengawas utama berhalangan, centang **pengawas pengganti** dan isi namanya. Pengganti tetap login dengan akun pengawas utama.
5. Isi kolom berita acara yang manual, tanda tangan di layar, lalu klik **Simpan**.
6. Klik **Unduh PDF** atau **Unduh Word**. Berita acara dan daftar hadir sudah tergabung dalam satu file.

## Jika siswa tidak bisa memberi izin Jangan Ganggu

Beberapa HP menyembunyikan menunya. Jalur manual: **Pengaturan, Notifikasi, Akses Jangan Ganggu (Do Not Disturb access), Ujiin, Izinkan**. Pada HP yang tidak punya menu ini, ujian tidak bisa dimulai di aplikasi. Minta siswa memakai HP teman yang cocok, di bawah pengawasan.

## Jika APK gagal dipasang

Pesan seperti "Aplikasi tidak terpasang", "Diblokir", atau HP terus "memindai" biasanya bukan karena APK rusak. Penyebabnya pemindai keamanan bawaan HP (Google Play Protect, Xiaomi GetApps, Oppo atau Realme App Market, Vivo i Manager, Samsung Auto Blocker). APK dari luar toko memang dicurigai karena belum dikenal.

Langkah yang bisa dicoba, berurutan:

1. Pasang dari file `.apk` yang diunduh langsung (jangan lewat aplikasi pengelola file pihak ketiga). Izinkan "Pasang aplikasi tidak dikenal" untuk Chrome atau aplikasi yang dipakai membuka file.
2. Kalau muncul peringatan Play Protect: ketuk **Detail**, lalu **Tetap instal**.
3. Kalau HP terus memindai atau menolak: matikan sementara pemindai HP itu.
   - Xiaomi, Redmi, POCO: GetApps, Profil, Pengaturan, matikan *Pemindaian keamanan* atau *Verifikasi instal*. Lalu Keamanan, Pengaturan, matikan *Pemindaian instal*.
   - Oppo, Realme: App Market, Saya, Pengaturan, matikan *Pindai keamanan saat instal*.
   - Vivo, iQOO: i Manager atau App Store, Pengaturan, matikan *Pemeriksaan keamanan instal*.
   - Samsung: Pengaturan, Keamanan, Auto Blocker, matikan sementara.
   - Semua HP: Play Store, ikon profil, Play Protect, Pengaturan, matikan *Pindai aplikasi dengan Play Protect*.
4. Pasang ulang. Setelah berhasil, pemindai boleh dinyalakan lagi.
5. Pesan "Aplikasi tidak terpasang" saat memperbarui: hapus versi lama dulu (Setelan, Aplikasi, Ujiin Siswa, Copot), lalu pasang versi baru. Ini terjadi bila tanda tangan APK lama berbeda.

Nama menu bisa berbeda di tiap merek dan versi Android.

### Tanda tangan tetap (untuk admin yang membuat APK)

Tanpa keystore, setiap build di GitHub Actions memakai kunci acak baru. APK baru jadi tidak bisa menimpa yang lama dan lebih sering ditolak pemindai. Cukup dibuat sekali:

1. Di komputer yang punya Java: `keytool -genkeypair -v -keystore ujiin.jks -alias ujiin -keyalg RSA -keysize 2048 -validity 10000`
2. Ubah ke base64: `base64 -w0 ujiin.jks` (Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("ujiin.jks"))`)
3. Di GitHub: Settings, Secrets and variables, Actions. Buat 4 secret: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` (ujiin), `KEY_PASSWORD`.
4. Simpan file `ujiin.jks` dan kata sandinya di tempat aman. Kalau hilang, APK berikutnya tidak bisa menimpa yang lama.

Nomor versi aplikasi (`versionCode`) naik otomatis di setiap build, jadi update APK bisa menimpa versi lama selama tanda tangannya sama.
