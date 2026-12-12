# Uji Beban (Load Testing)

Tujuan: memastikan server kuat saat ratusan siswa ujian bersamaan. Script k6 mensimulasikan
alur nyata: login, mulai ujian, heartbeat tiap 60 detik, simpan jawaban, lalu kumpulkan.

## Aturan penting
- Jalankan di **server uji** (deploy terpisah, database terpisah), **bukan produksi** dan bukan jam ujian.
- Endpoint `/api/login-test` dan `/api/login-test/start` mati (404) kecuali env `ENABLE_LOGIN_TEST=true`.
  Aktifkan hanya di server uji, jangan di produksi.
- Jangan uji dengan data siswa asli.

## Persiapan
1. Buat project Vercel kedua (mis. `ujiin-staging`) + database Postgres terpisah (Neon/Supabase gratis), jalankan migrasi.
2. Set env di staging: semua env biasa + `ENABLE_LOGIN_TEST=true`.
3. Isi data uji: 1 kelas, N siswa (NISN + password diketahui), 1 ujian PUBLISHED yang sedang berlangsung
   (waktu mulai sudah lewat, selesai cukup lama) untuk kelas itu, lalu catat `EXAM_ID` dan token ujian.
4. Buat `users.json`: `[{"nisn":"...","password":"..."}, ...]` (jumlah >= VUS supaya tiap virtual user punya akun sendiri).
5. Pasang k6: https://grafana.com/docs/k6/latest/set-up/install-k6/

## Menjalankan
```bash
k6 run \
  -e BASE_URL=https://ujiin-staging.vercel.app \
  -e EXAM_ID=<id ujian> -e EXAM_TOKEN=<token> \
  -e USERS_FILE=users.json -e VUS=100 -e EXAM_SECONDS=300 \
  testing/load-testing/exam-flow.js
```
Naikkan bertahap: 100 -> 300 -> 500 -> 1000 siswa. Satu akun hanya bisa submit sekali; reset
ujian/hasil di data uji sebelum mengulang.

## Cara membaca hasil
Lolos bila: `http_req_failed < 2%`, `p(95) < 2 detik`, `failed_steps < 10`.
Beban kasar: 500 siswa = sekitar 33 request/detik hanya dari heartbeat, ditambah simpan jawaban.

Yang perlu dipantau saat uji:
- Koneksi database (batas koneksi paket gratis Neon/Supabase); gunakan pooler bila error "too many connections".
- Dashboard Vercel: error 5xx, durasi function, dan batas paket gratis (invocations, CPU time).
- Login serentak: hashing password (bcrypt) paling berat di CPU; kalau lambat, minta siswa masuk bertahap.
