# Ujiin: Aplikasi Ujian Online untuk Sekolah

Ujiin adalah aplikasi ujian berbasis komputer (CBT, Computer Based Test). Siswa mengerjakan ujian lewat HP atau komputer. Guru dan admin mengatur soal, jadwal, dan nilai dari satu tempat.

Dibuat dengan Next.js, TypeScript, Tailwind CSS, Prisma, dan PostgreSQL.

## Isi Halaman Ini

1. [Apa saja yang bisa dilakukan Ujiin](#apa-saja-yang-bisa-dilakukan-ujiin)
2. [Alur singkat hari ujian](#alur-singkat-hari-ujian)
3. [Cara pakai untuk setiap peran](#cara-pakai-untuk-setiap-peran)
4. [Format file Excel untuk impor](#format-file-excel-untuk-impor)
5. [Aplikasi Android untuk siswa](#aplikasi-android-untuk-siswa)
6. [Aplikasi desktop untuk guru dan admin](#aplikasi-desktop-untuk-guru-dan-admin)
7. [Memasang Ujiin di komputer sendiri](#memasang-ujiin-di-komputer-sendiri)
8. [Menayangkan ke internet (deploy)](#menayangkan-ke-internet-deploy)
9. [Pengujian](#pengujian)
10. [Kontak dan lisensi](#kontak-dan-lisensi)

---

## Apa saja yang bisa dilakukan Ujiin

**Ujian**
- 5 jenis soal: Pilihan Ganda, Pilihan Ganda Kompleks, Benar-Salah, Menjodohkan, dan Esai.
- Jenis ujian bisa dibuat sendiri (Ulangan Harian, Tengah Semester, Ujian Sekolah, dan lainnya).
- Soal bisa diimpor dari Excel dan diekspor ke Word.
- Nilai dihitung otomatis. Rekap nilai bisa diunduh ke Excel.

**Menjaga ujian tetap jujur**
- Ujian berjalan di layar penuh. Keluar dari layar penuh, pindah tab, atau pindah aplikasi dicatat sebagai pelanggaran.
- Pelanggaran ke-3 otomatis mengeluarkan siswa (status `CHEATED`).
- **Satu akun hanya bisa dipakai di satu perangkat.** Kalau ada yang mencoba masuk dari perangkat lain, login baru ditolak dan kejadiannya muncul di halaman Monitoring.
- Absen kehadiran dengan tanda tangan di layar hanya bisa dilakukan saat jadwal ujian berlangsung.

**Tahan sinyal jelek**
- Jawaban disimpan dulu di perangkat siswa, lalu dikirim ke server di latar belakang. Kalau sinyal putus, jawaban tidak hilang.
- Setelah halaman di-refresh, siswa bisa lanjut tanpa mengetik token lagi.

**Kemudahan untuk guru dan admin**
- **Login siswa dengan QR:** setiap kartu ujian siswa punya kode QR. Siswa tinggal memindainya.
- **Berita Acara dan Daftar Hadir otomatis:** admin mengunggah template Word, sistem mengisi nama siswa, tanda tangan siswa, dan data ujian. Hasilnya satu file PDF atau Word.
- **Monitoring langsung:** status koneksi, jumlah pelanggaran, dan siswa bermasalah ada di urutan teratas.
- **Aplikasi Android khusus siswa** dengan kunci layar, blokir notifikasi, dan anti screenshot.
- **Aplikasi desktop** (Windows dan Linux) untuk guru dan admin.

---

## Alur singkat hari ujian

1. **Persiapan data.** Admin mengisi data kelas, mapel, dan siswa (bisa impor Excel). Guru mengisi bank soal.
2. **Atur jadwal.** Admin membuat jadwal ujian, memilih kelas, durasi, dan guru pengawas.
3. **Cetak kartu.** Admin mencetak kartu ujian siswa (berisi NISN, password, dan QR).
4. **Hari ujian.** Pengawas membuat token dan membagikannya. Siswa login, absen, lalu mengerjakan soal.
5. **Pantau.** Pengawas melihat Monitoring selama ujian berjalan.
6. **Selesai.** Pengawas mengisi berita acara dan mengunduh dokumennya. Guru memeriksa esai dan mengunduh rekap nilai.

---

## Cara pakai untuk setiap peran

### Admin

Menu admin ada di bagian atas halaman (di HP, buka lewat tombol garis tiga).

1. **Data Pengguna:** tambah, ubah, atau impor guru dan admin dari Excel.
2. **Data Master:** isi Kelas, Mapel (termasuk guru pengampu per kelas), Siswa, Jenis Ujian, Agama, dan Tahun Ajaran. Siswa bisa diimpor dari Excel.
3. **Cetak Kartu Ujian:** di Data Master Siswa, pilih siswa lalu klik **Cetak Kartu**. Setiap kartu punya QR untuk login. Mencetak kartu baru atau mengganti password membuat QR lama tidak berlaku, jadi kartu lama harus dicetak ulang.
4. **Jadwal Ujian:** buat jadwal (mapel, kelas, waktu mulai dan selesai, durasi, pengacakan soal) dan tentukan guru pengawas.
5. **Kenaikan Kelas:** naikkan kelas atau luluskan siswa di akhir tahun ajaran.
6. **Berita Acara & Absen:** siapkan template Word untuk berita acara dan daftar hadir.
   - Klik **Cara Pemakaian** di pojok kanan atas halamannya untuk panduan singkat dan cara menulis template.
   - Unduh contoh template, ubah di Word, lalu unggah dan klik **Pakai template ini**. Hanya satu template per jenis yang aktif.
   - Penanda seperti `{{NAMA}}` atau `{{MAPEL}}` akan diganti otomatis. Untuk tanda tangan siswa tulis `{{%TTD}}`, untuk tanda tangan pengawas tulis `{{%TTD_PENGAWAS}}`.
   - Penanda lain yang kamu buat sendiri (misalnya `{{KEJADIAN}}`) otomatis menjadi kolom isian untuk pengawas.
7. **Hapus hasil siswa:** di halaman jadwal, hasil ujian seorang siswa bisa dihapus bila ujiannya perlu diulang.
8. **Pengaturan:** pengaturan umum aplikasi.

### Guru

1. **Soal:** buat soal satu per satu atau impor dari Excel (lihat [format Excel](#format-file-excel-untuk-impor)). Soal bisa diekspor ke Word. Total bobot soal dalam satu ujian sebaiknya 100.
2. **Penilaian:** soal pilihan dinilai otomatis. Untuk esai, buka halaman penilaian, beri nilai, lalu klik **Simpan & Konfirmasi Nilai Akhir**.
3. **Rekap Nilai:** setelah ujian selesai, unduh rekap nilai ke Excel.
4. **Monitoring:** lihat bagian Guru Pengawas di bawah bila kamu bertugas mengawas.

### Guru Pengawas

Pengawas ditentukan admin di jadwal ujian. Semua langkah ada di menu **Monitoring**.

1. **Buka jadwal.** Jadwal tampil saat waktu ujian tiba. Jadwal tetap terlihat selama masih ada siswa yang memakai tambahan waktu.
2. **Buat token.** Klik **Buat Token** lalu bagikan ke siswa.
3. **Pantau siswa.** Siswa yang butuh perhatian ada di paling atas: terputus, dikeluarkan, lalu yang punya pelanggaran.
4. **Login ganda.** Jika akun siswa dipakai di perangkat lain, muncul tanda **Login ganda terdeteksi**. Klik **Bebaskan Login** bila siswa memang pindah perangkat.
5. **Reset Sesi.** Dipakai bila siswa error atau keluar sendiri. Pastikan penyebabnya jelas dulu.
6. **Tambah Waktu.** Beri tambahan waktu untuk satu siswa (misalnya HP bermasalah) atau untuk semua yang sedang mengerjakan.
7. **Berita Acara & Absen.** Klik tombolnya pada jadwal untuk membuka halaman khusus:
   - Tampilkan **QR absen** dan **kode 6 karakter** (untuk siswa yang kameranya bermasalah). Kode bisa diganti.
   - Lihat siapa yang sudah absen. Tanda tangan siswa masuk otomatis ke daftar hadir.
   - **Pengawas pengganti:** bila pengawas utama berhalangan, pengganti tetap login dengan akun pengawas utama. Centang pilihan pengganti lalu isi namanya.
   - Isi kolom berita acara yang manual, **tanda tangan di layar**, lalu klik **Simpan**.
   - Klik **Unduh PDF** atau **Unduh Word**. Berita acara dan daftar hadir sudah tergabung dalam satu file.

### Siswa

1. **Login.** Ada dua cara: ketik **NISN dan password**, atau klik **Masuk dengan QR kartu** lalu arahkan kamera ke QR di kartu ujian.
2. **Absen kehadiran.** Saat jadwal ujian dimulai, tombol **Absen Kehadiran** muncul. Scan QR dari pengawas, atau pilih ketik kode. Lalu tanda tangan di layar dan klik **Kirim**. Absen hanya bisa satu kali per jadwal.
3. **Masuk ujian.** Masukkan **token** dari pengawas.
4. **Mengerjakan.** Ujian berjalan di layar penuh. Jangan keluar dari layar penuh, pindah tab, atau membuka aplikasi lain. Pelanggaran ke-3 mengeluarkan kamu dari ujian. Kalau sinyal putus, tetap kerjakan. Jawaban dikirim otomatis saat sinyal kembali.
5. **Selesai.** Klik **Kumpulkan**. Jika waktu habis, jawaban terkumpul otomatis.
6. **HP Android.** Pakai aplikasi [Ujiin Siswa](#aplikasi-android-untuk-siswa). Panduan lengkapnya ada di [docs/PANDUAN-UJIAN-HP.md](docs/PANDUAN-UJIAN-HP.md).

---

## Format file Excel untuk impor

Baris pertama (judul kolom) harus sama persis dengan contoh di bawah. Gunakan huruf yang sama (huruf besar dan kecil dibedakan).

### 1. Impor siswa

| nisn       | name           | className | religion |
| :--------- | :------------- | :-------- | :------- |
| 0051234567 | Otong Surotong | X TKJ     | Islam    |
| 0069876543 | Mei Mei        | XI ATR    | Kristen  |

- `nisn`: harus unik, tidak boleh sama dengan siswa lain.
- `name`: nama lengkap siswa.
- `className`: harus sama persis dengan nama kelas yang sudah dibuat admin (misalnya `X TKJ`).
- `religion`: Islam, Kristen, Katolik, Hindu, Buddha, atau Konghucu.

### 2. Impor guru

| Nama Lengkap        | Username    | Password    | Peran |
| :------------------ | :---------- | :---------- | :---- |
| Budi Setiadi, M.Kom | budisetiadi | Password123 | GURU  |
| Siti Aminah, S.Pd   | sitiaminah  | Password123 | GURU  |

- `Username`: dipakai guru untuk login.
- `Peran`: tulis `GURU` dengan huruf besar.

### 3. Impor soal

Semua jenis soal bisa ada dalam **satu file Excel**, dipisah per **sheet**. Jangan mengubah nama sheet berikut:

- **`PG`**: Pilihan Ganda biasa
- **`PG Kompleks`**: Pilihan Ganda Kompleks
- **`Menjodohkan`**: Menjodohkan
- **`Benar Salah`**: Benar-Salah
- **`Esai`**: Esai atau uraian

#### Pilihan Ganda

| Teks_Soal                          | Opsi_A  | Opsi_B  | Opsi_C   | Opsi_D | Opsi_E | Kunci_Jawaban | Skor |
| :--------------------------------- | :------ | :------ | :------- | :----- | :----- | :------------ | :--- |
| Ibukota negara Indonesia adalah... | Jakarta | Bandung | Surabaya | Medan  | Bali   | A             | 2    |

- `Teks_Soal`: wajib diisi.
- `Opsi_A` sampai `Opsi_E`: pilihan jawaban. Kalau hanya sampai D, kosongkan `Opsi_E`.
- `Kunci_Jawaban`: satu huruf besar (`A` sampai `E`).
- `Skor`: angka bulat, bobot nilai bila benar.

#### Pilihan Ganda Kompleks

Siswa boleh memilih lebih dari satu jawaban.

| Teks_Soal                                      | Opsi_A | Opsi_B    | Opsi_C | Opsi_D    | Opsi_E     | Kunci_Jawaban | Skor |
| :--------------------------------------------- | :----- | :-------- | :----- | :-------- | :--------- | :------------ | :--- |
| Yang termasuk bahasa pemrograman web adalah... | Word   | Photoshop | PHP    | CorelDraw | JavaScript | C,E           | 2    |

- `Kunci_Jawaban`: huruf yang benar, dipisah koma **tanpa spasi** (contoh `C,E`).

#### Menjodohkan

Pasangan dan skor ditulis langsung di kolom opsi, dipisah tanda `|`.

| Teks_Soal               | Opsi_A                    | Opsi_B                        | Opsi_C               | Opsi_D | Opsi_E |
| :---------------------- | :------------------------ | :---------------------------- | :------------------- | :----- | :----- |
| Pasangkan dengan tepat! | Indonesia \| Jakarta \| 2 | Malaysia \| Kuala Lumpur \| 2 | Jepang \| Tokyo \| 2 |        |        |

- Format tiap opsi: `Pernyataan | Pasangan | Skor`. Beri spasi di kiri dan kanan tanda `|`.
- Pasangan diacak otomatis saat tampil ke siswa.
- Kolom `Kunci_Jawaban` dan `Skor` boleh dikosongkan, karena skor dihitung dari tiap pasangan.
- Nilai tiap pasangan dijumlahkan. Contoh: 5 pasangan dengan skor 2 per pasangan, total nilai soal 10.

#### Esai

Kolom opsi dikosongkan. Siswa mengetik jawabannya.

| Teks_Soal                             | Opsi_A | Opsi_B | Opsi_C | Opsi_D | Opsi_E | Kunci_Jawaban                      | Skor |
| :------------------------------------ | :----- | :----- | :----- | :----- | :----- | :--------------------------------- | :--- |
| Jelaskan visi dan misi desa Banuroja! |        |        |        |        |        | Visi: Maju bersama... Misi: 1. ... | 10   |

- `Kunci_Jawaban`: pedoman jawaban atau kata kunci. Tidak terlihat oleh siswa, hanya untuk guru saat memeriksa.
- `Skor`: nilai maksimal bila jawaban sempurna.

#### Benar-Salah

| Teks_Soal                                        | Opsi_A | Opsi_B | Opsi_C | Opsi_D | Opsi_E | Kunci_Jawaban | Skor |
| :----------------------------------------------- | :----- | :----- | :----- | :----- | :----- | :------------ | :--- |
| Javascript adalah bahasa pemrograman             |        |        |        |        |        | BENAR         | 2    |
| Ibukota negara Indonesia saat ini adalah Bandung |        |        |        |        |        | SALAH         | 2    |

- Kolom opsi dikosongkan. Tombol Benar dan Salah muncul otomatis.
- `Kunci_Jawaban`: `BENAR` atau `SALAH` (huruf besar).

---

## Aplikasi Android untuk siswa

Aplikasi **Ujiin Siswa** adalah jendela khusus ke website Ujiin. Hanya halaman login siswa, beranda siswa, dan ruang ujian yang bisa dibuka. Guru dan admin tetap memakai browser.

**Pengaman di dalam aplikasi**
- **Kunci layar (screen pinning):** tombol Home dan Recents diblokir. Kalau siswa melepas kunci, tercatat sebagai pelanggaran dan kunci dipasang lagi.
- **Notifikasi diblokir** (mode Jangan Ganggu) selama ujian. Pengaturan HP dikembalikan setelah ujian.
- **Gerbang ujian:** soal baru muncul setelah izin Jangan Ganggu dan kunci layar aktif.
- Screenshot dan rekam layar menghasilkan layar hitam. Sentuhan saat ada tampilan lain di atas aplikasi diabaikan.
- Mode kiosk penuh (Device Owner) tersedia untuk HP atau tablet milik sekolah.

**Mendapatkan aplikasi**
- Unduh dari tombol unduh di halaman depan website, atau dari halaman [Releases](../../releases) di GitHub.
- Untuk membuat APK sendiri: GitHub **Actions**, pilih **Build APK Ujiin**, klik **Run workflow**. Isi `app_url` (alamat website, wajib `https://`) dan `release_tag` (misalnya `v1.0.0`) supaya APK otomatis terbit di Releases. Hasilnya juga berisi file `.aab` untuk Play Store.
- Langkah lengkap, tanda tangan (keystore), dan mode kiosk ada di [android/README.md](android/README.md).

**Pembaruan aplikasi**
- Perubahan di website langsung terlihat di HP siswa, tanpa pasang ulang. APK baru hanya perlu bila kode Android berubah.
- Aplikasi memberi tahu siswa lewat pita **Versi baru aplikasi tersedia** di beranda siswa (tidak muncul saat ujian). Siswa menekan **Perbarui** lalu mengonfirmasi pemasangan.
- Admin cukup mengisi `APK_LATEST_VERSION_CODE` di server setiap merilis APK baru. Angkanya diambil dari ringkasan workflow Build APK. Detail di [docs/PLAY-STORE-DAN-UPDATE.md](docs/PLAY-STORE-DAN-UPDATE.md).
- Play Store bersifat opsional. APK dari GitHub Releases sudah cukup untuk sekolah.

**Catatan:** tanpa keystore, setiap build APK memakai kunci acak, sehingga versi baru gagal menimpa versi lama. Isi 4 secret `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` di pengaturan repositori GitHub agar pembaruan mulus.

Opsional: set `EXAM_REQUIRE_APP=true` di server agar ujian hanya bisa dibuka lewat aplikasi. Ini memeriksa User-Agent, jadi hanya menutup cara paling mudah dan bukan jaminan mutlak.

---

## Aplikasi desktop untuk guru dan admin

Aplikasi ringan untuk Windows (satu file `.exe`) dan Linux (satu file `.tar.gz`). Fiturnya mengikuti web: monitoring, penilaian, soal, jadwal, bebaskan login, hapus hasil siswa, dan lainnya. Tombol **Berita Acara & Absen** membuka halaman web di browser karena PDF dan tanda tangan dibuat di browser.

Unduh dari halaman depan website atau Releases. Panduan dan cara build ada di [desktop/README.md](desktop/README.md).

---

## Memasang Ujiin di komputer sendiri

Untuk pengembang. Butuh Node.js 18 atau lebih baru dan PostgreSQL.

### 1. Ambil kode

```bash
git clone https://github.com/ruspian/ujiin.git
cd ujiin
npm install
```

### 2. Isi pengaturan (environment)

Buat file `.env` di folder utama:

```env
# WAJIB di production: teks acak dan panjang (contoh: openssl rand -base64 32).
# Juga dipakai untuk menandatangani sesi login siswa.
AUTH_SECRET=ganti-dengan-teks-acak-panjang

# Alamat database PostgreSQL
DATABASE_URL="postgresql://user:password@localhost:5432/ujiin?schema=public"

# Untuk unggah gambar soal
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=NAMA_CLOUD_ANDA
NEXT_PUBLIC_CLOUDINARY_API_KEY=API_KEY_ANDA
CLOUDINARY_API_SECRET=API_SECRET_ANDA

# Opsional: ujian hanya bisa dibuka lewat aplikasi Android
# EXAM_REQUIRE_APP=true

# Opsional: info versi aplikasi Android untuk pita "Versi baru tersedia"
# APK_LATEST_VERSION_CODE=8
# APK_DOWNLOAD_URL=https://github.com/ruspian/ujiin/releases/latest/download/ujiin-siswa.apk
# PLAY_STORE_URL=https://play.google.com/store/apps/details?id=com.ujiin.exam

# Opsional: folder dasar tombol unduh aplikasi (bila memakai fork sendiri)
# NEXT_PUBLIC_DOWNLOAD_URL=https://github.com/ruspian/ujiin/releases/latest/download
```

`APK_DOWNLOAD_URL` boleh dikosongkan. Bawaannya sudah menunjuk ke rilis terbaru.

### 3. Siapkan database

```bash
npx prisma migrate dev
npx prisma generate
```

### 4. Jalankan

```bash
npm run dev
```

Buka http://localhost:3000.

---

## Menayangkan ke internet (deploy)

Ujiin siap dipasang di layanan serverless seperti Vercel.

- **Database:** pakai connection pooling (Prisma Accelerate atau PgBouncer) supaya koneksi PostgreSQL tidak habis saat ujian serentak.
- **Build:** `npm run build` sudah menjalankan migrasi database. **Jalankan update yang berisi migrasi di luar jam ujian**, karena migrasi menyentuh tabel yang dipakai ujian.
- **AUTH_SECRET:** kalau diganti, semua siswa harus login ulang.
- **Batas waktu:** pastikan proses tidak melewati batas durasi layanan serverless. Pembuatan PDF berita acara dilakukan di browser, jadi tidak membebani server.
- **Setelah merilis APK baru:** ubah `APK_LATEST_VERSION_CODE` di pengaturan environment hosting lalu deploy ulang.

---

## Pengujian

```bash
npm run test
```

Perintah ini menjalankan 500+ pengujian otomatis (Vitest) untuk form, logika aplikasi, kontrol akses, dan server actions. Uji beban dengan k6 tersedia di `testing/load-testing/login-stress.ts`: jalankan server mode production (`npm run build && npm run start`), lalu `k6 run testing/load-testing/login-stress.ts`.

---

## Kontak dan lisensi

Kendala pemakaian atau instalasi:

- **Pengembang:** Ruspian Majid
- **Email:** ruspianntb@gmail.com
- **GitHub:** github.com/ruspian

Dukung proyek ini lewat [Saweria](https://saweria.co/ruspian).

Dirilis dengan [Lisensi MIT](LICENSE). Kamu bebas memakai, mengubah, dan membagikannya selama menyertakan pemberitahuan hak cipta dan lisensi.

Dibuat oleh Ruspian Majid.
