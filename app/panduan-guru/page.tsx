import DaftarLangkah from "@/components/layout/DaftarLangkah";

const panduanSteps = [
  {
    judul: "Membuat Soal",
    isi: "Langkah pertama sebelum memulai ujian adalah menyiapkan soal. Anda bisa membuat berbagai tipe soal mulai dari Pilihan Ganda, Menjodohkan, hingga Esai.",
    catatan: [
      "Gunakan fitur editor teks untuk menambahkan gambar atau rumus pada soal.",
      'Total bobot SEMUA soal maksimal 100 (mis. 25 soal pilihan ganda × bobot 4). Pantau indikator "Total bobot" di daftar soal: hijau berarti sudah pas 100.',
      "Untuk soal Menjodohkan, pastikan pasangan kunci jawaban sudah tepat.",
      "Gunakan Template soal dalam format excel untuk memudahkan pembuatan soal.",
    ],
  },
  {
    judul: "Memantau Ruang Ujian",
    isi: "Saat ujian berlangsung, Anda dapat memantau aktivitas siswa secara real-time melalui dashboard.",
    catatan: [
      "Perhatikan indikator warna pada status siswa (Sedang Mengerjakan / Selesai).",
      "Sistem Anti-Nyontek akan otomatis mencatat jika ada siswa yang mencoba keluar dari tab browser atau membuka aplikasi lain.",
      "Anda berhak mereset sesi siswa jika terjadi kendala teknis darurat.",
    ],
  },
  {
    judul: "Koreksi Manual & Rekap Nilai",
    isi: "Sistem akan menilai otomatis soal Pilihan Ganda. Untuk soal Esai, Anda disediakan halaman khusus untuk memberikan nilai secara manual.",
    catatan: [
      "Masuk ke menu Penilaian, pilih siswa yang sudah selesai ujian.",
      "Baca jawaban Esai siswa dan berikan poin pada kolom yang disediakan, lalu klik Simpan.",
      "Nilai akhir akan terakumulasi otomatis dan siap untuk diekspor ke format Excel/PDF.",
    ],
  },
];

export default function PanduanGuruPage() {
  return (
    <DaftarLangkah
      judul="Panduan guru"
      pengantar="Tiga langkah menyelenggarakan ujian: buat soal, jadwalkan, lalu pantau."
      langkah={panduanSteps}
      tautan={[
        { href: "/", label: "Beranda" },
        { href: "/dashboard", label: "Buka dashboard", utama: true },
      ]}
    />
  );
}
