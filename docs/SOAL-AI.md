# Soal AI (opsional)

Tombol **Soal AI** di halaman bank soal guru membuat *draf* soal dari topik/materi.
Guru memeriksa, mencentang, lalu menyimpan. Tidak ada soal yang tersimpan otomatis.

Fitur ini **mati** sampai admin mengisi API key. Tanpa API key tombolnya tidak muncul.

## Mengaktifkan (gratis, Google Gemini)

1. Buka <https://aistudio.google.com/apikey>, buat API key.
2. Di Vercel: Project, Settings, Environment Variables, tambahkan:
   - `AI_API_KEY` = key tadi
3. Redeploy.

Pengaturan lain (opsional):

| Variabel | Default | Keterangan |
|---|---|---|
| `AI_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta/openai` | Endpoint kompatibel OpenAI |
| `AI_MODEL` | `gemini-flash-latest` | Nama model |

Penyedia lain yang kompatibel, mis. Groq: `AI_BASE_URL=https://api.groq.com/openai/v1`,
`AI_MODEL=llama-3.3-70b-versatile`.

## Batas dan keamanan

- Maksimal 10 soal per permintaan, 15 permintaan per guru per jam (menjaga kuota gratis).
- Hanya guru pengampu mapel itu yang bisa memakainya.
- Yang dikirim ke penyedia AI hanya nama mapel, topik, dan materi yang ditempel guru.
  Jangan tempel data pribadi siswa. Paket gratis biasanya boleh dipakai penyedia untuk
  meningkatkan layanan mereka.
- Soal dari AI divalidasi seperti import Excel (kunci harus ada di pilihan, skor > 0);
  yang tidak valid dibuang.
- Kunci jawaban AI bisa salah. Selalu periksa sebelum menyimpan.
