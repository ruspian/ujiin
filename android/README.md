# Ujiin Android (Aplikasi Ujiin Siswa)

Aplikasi ini **khusus siswa**. Isinya jendela (WebView) ke website Ujiin yang sudah online. Yang bisa dibuka hanya halaman login siswa, beranda siswa, dan ruang ujian. Guru dan admin tetap memakai browser.

Yang ditambahkan aplikasi ini: **mengunci HP selama ujian**.

## Cara membuat APK

### Paling mudah: lewat GitHub Actions

1. Pastikan kode proyek (termasuk folder `android/` dan `.github/`) sudah ada di GitHub.
2. Buka tab **Actions**, pilih **Build APK Ujiin**, klik **Run workflow**.
3. Isi `app_url` dengan alamat website Ujiin (wajib `https://`).
4. Isi `release_tag` (misalnya `v1.0.0`) bila ingin APK langsung terbit di halaman **Releases**. Kosongkan bila hanya butuh file sementara.
5. Setelah selesai:
   - APK ada di **Releases** (bila `release_tag` diisi) atau di bagian **Artifacts** (`ujiin-apk`).
   - File `.aab` (untuk Play Store) ada di Artifacts (`ujiin-aab`).
6. Lihat **Summary** di halaman run. Di sana tertulis `versionCode` build ini.

Nama file APK di Releases selalu `ujiin-siswa.apk`, jadi tombol unduh di website tidak perlu diubah setiap rilis.

### Tanda tangan APK (keystore), sangat disarankan

Tanpa keystore, setiap build memakai kunci acak yang berbeda. Akibatnya versi baru tidak bisa menimpa versi lama (siswa harus uninstall dulu). Buat keystore sekali saja:

```bash
keytool -genkeypair -v -keystore ujiin.jks -alias ujiin -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 ujiin.jks   # salin hasilnya
```

Lalu di GitHub buka **Settings, Secrets and variables, Actions** dan buat 4 secret:

| Secret              | Isi                          |
| :------------------ | :--------------------------- |
| `KEYSTORE_BASE64`   | hasil base64 dari `ujiin.jks`|
| `KEYSTORE_PASSWORD` | kata sandi keystore          |
| `KEY_ALIAS`         | `ujiin`                      |
| `KEY_PASSWORD`      | kata sandi kunci             |

Simpan file `.jks` dan kata sandinya di tempat aman. Kalau hilang, APK berikutnya tidak bisa menimpa aplikasi lama.

### Lewat Android Studio atau komputer sendiri

Butuh JDK 17 dan Android SDK 36.

```bash
cd android
gradle assembleRelease -PujiinUrl=https://ujian.sekolahku.sch.id
# hasil: app/build/outputs/apk/release/app-release.apk
```

Opsi tambahan: `-PujiinAppName="CBT Sekolah"` dan `-PujiinStrictDeviceCheck=false`.

## Pembaruan aplikasi

- Perubahan di website langsung terlihat di HP siswa. APK baru hanya perlu bila kode Android berubah.
- Aplikasi bisa memberi tahu siswa kalau ada versi baru. Di beranda siswa muncul pita **Versi baru aplikasi tersedia** dengan tombol **Perbarui** (tidak muncul saat ujian).
- Agar pita muncul, isi `APK_LATEST_VERSION_CODE` di environment server dengan angka `versionCode` dari ringkasan workflow, lalu deploy ulang. Lakukan ini setiap merilis APK baru.
- Siswa yang masih memakai APK lama (sebelum fitur ini ada) perlu memasang APK terbaru sekali secara manual.
- Panduan lengkap termasuk Play Store (opsional): [docs/PLAY-STORE-DAN-UPDATE.md](../docs/PLAY-STORE-DAN-UPDATE.md).

## Pengaman saat ujian (halaman `/ujian/...`)

- Screenshot dan rekam layar menghasilkan layar hitam.
- **Kunci layar (screen pinning):** tombol Home dan Recents diblokir, tombol Back dimatikan. Statusnya dicek tiap detik. Kalau siswa melepasnya, tercatat sebagai pelanggaran dan kunci dipasang ulang. Kalau siswa menolak dialog kunci, diminta lagi dan dicatat.
- Pesan sistem "layar disematkan" yang muncul sesaat setelah kunci aktif tidak dihitung sebagai pelanggaran.
- Sentuhan saat ada tampilan lain di atas aplikasi diabaikan. Bar sistem langsung disembunyikan lagi.
- Layar selalu menyala dan tampil penuh.
- Dicatat sebagai pelanggaran: keluar aplikasi, notifikasi atau tampilan lain yang mengambil fokus, split-screen, PiP, dan screenshot (Android 14 ke atas).
- Ujian ditolak bila USB debugging aktif atau HP di-root (bisa dimatikan).
- Hanya HTTPS dan sertifikat bawaan sistem. WebView tidak bisa diperiksa dari luar.
- Membuka situs lain diblokir.

Pelanggaran dikirim ke server. **Pelanggaran ke-3 otomatis mengeluarkan siswa** (status CHEATED).

## Fitur lain di aplikasi

- **Login dengan QR kartu:** aplikasi meminta izin kamera hanya di halaman login (tidak saat ujian). Izin kamera tidak diberikan ke WebView selama ujian berlangsung.
- **Absen kehadiran:** scan QR dari pengawas juga memakai kamera di beranda siswa.
- **Ikon:** logo buku teal, sama dengan website dan aplikasi desktop.

## Wajibkan ujian lewat aplikasi

Di server, set `EXAM_REQUIRE_APP=true`. Ujian yang dibuka lewat browser biasa akan dialihkan. Ini memeriksa User-Agent, jadi hanya menutup cara paling mudah dan bukan jaminan mutlak.

## Target API 36

Mulai 31 Agustus 2026, Google Play mewajibkan target API 36 (Android 16). Proyek ini sudah memakainya (`targetSdk 36`, AGP 8.9.1, Gradle 8.11.1). Tampilan sudah diberi jarak agar tidak tertutup status bar atau keyboard. **Coba dulu di 1 sampai 2 HP dan tablet** sebelum dipakai ujian: tampilan, kunci layar, dan scan QR.

## Mode kiosk (Device Owner), khusus HP milik sekolah

Dengan mode ini ujian terkunci penuh tanpa dialog. Siswa tidak bisa keluar lewat Back+Recents, Home, atau notifikasi. Aplikasi mendeteksinya otomatis. Tanpa mode ini, aplikasi tetap jalan dengan kunci layar biasa.

**Syarat:** HP baru atau habis reset pabrik, belum ada akun Google atau akun lain di dalamnya, dan USB debugging dinyalakan sementara. Dari komputer yang terhubung ke HP:

```bash
adb install app-release.apk
adb shell dpm set-device-owner com.ujiin.exam/.KioskAdminReceiver
```

Bila berhasil, muncul "Success". Setelah itu USB debugging boleh dimatikan.

Melepas status ini: `adb shell dpm remove-active-admin com.ujiin.exam/.KioskAdminReceiver` atau reset pabrik. Mode ini tidak bisa dipasang di HP pribadi siswa yang sudah dipakai. Gunakan HP atau tablet sekolah. Pastikan guru tahu cara melepas kunci (setelah ujian selesai, aplikasi membuka kunci sendiri).

## Batasan

- Tanpa Device Owner, kunci layar tetap menampilkan dialog konfirmasi ke siswa sekali. Siswa yang paham bisa keluar dengan menekan Back dan Recents bersamaan. Keluarnya tercatat sebagai pelanggaran dan kunci dipasang ulang. Untuk kunci penuh, pakai mode kiosk.
- Aplikasi belum dites di semua jenis HP. Coba dulu pada beberapa HP sebelum hari ujian.
