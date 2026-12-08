import DaftarLangkah from "@/components/layout/landing/DaftarLangkah";

const panduanSiswaSteps = [
  {
    judul: "Login ke Dashboard Siswa",
    isi: "Buka aplikasi Ujiin melalui browser di HP atau Laptop. Gunakan NISN serta Password yang sudah diberikan oleh pihak sekolah untuk masuk.",
    catatan: [
      "Pastikan koneksi internet kamu stabil sebelum login untuk menghindari kendala saat ujian.",
    ],
  },
  {
    judul: "Masukkan Token Ujian",
    isi: "Di halaman utama, kamu akan melihat daftar ujian yang sedang aktif. Klik tombol 'Mulai' dan masukkan Token Ujian yang diberikan oleh guru pengawas.",
    catatan: [
      "Token ujian bersifat rahasia dan biasanya baru dibagikan beberapa menit sebelum waktu ujian dimulai.",
    ],
  },
  {
    judul: "Mengerjakan Soal",
    isi: "Baca setiap soal dengan teliti. Gunakan tombol navigasi di layar untuk berpindah antar soal. Jawaban kamu akan otomatis tersimpan ke server setiap kali kamu memilih atau mengetik jawaban.",
    catatan: [
      "Untuk soal Esai, perhatikan batas waktu agar kamu punya cukup waktu untuk mengetik jawaban.",
    ],
  },
  {
    judul: "Aturan selama ujian",
    isi: "Ujiin dilengkapi sistem Anti-Kecurangan. Jangan pernah mencoba keluar dari mode layar penuh (fullscreen), membuka tab baru, atau membuka aplikasi lain selama ujian berlangsung.",
    catatan: [
      "Setiap pelanggaran akan dicatat otomatis oleh sistem dan dilaporkan langsung ke layar guru pengawas!",
    ],
  },
  {
    judul: "Selesai & Kumpulkan",
    isi: "Jika semua soal sudah terjawab dan waktu masih tersisa, periksa kembali jawabanmu. Klik tombol 'Selesai & Kumpulkan' jika sudah yakin.",
    catatan: [
      "Jika waktu habis, sistem akan otomatis mengumpulkan jawaban kamu yang sudah tersimpan.",
    ],
  },
];

export default function PanduanSiswaPage() {
  return (
    <DaftarLangkah
      judul="Panduan siswa"
      pengantar="Alur mengikuti ujian di Ujiin, dari login sampai mengumpulkan jawaban."
      langkah={panduanSiswaSteps}
      tautan={[
        { href: "/", label: "Beranda" },
        { href: "/login-siswa", label: "Masuk ujian", utama: true },
      ]}
    />
  );
}
