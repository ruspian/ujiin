import DokumenHukum from "@/components/layout/landing/DokumenHukum";

const bagian = [
  {
    judul: "Perlindungan data",
    isi: "Ujiin tidak menjual, membagikan, atau menyalahgunakan data sekolah, guru, maupun siswa kepada pihak ketiga untuk kepentingan komersial atau iklan.",
  },
  {
    judul: "Data yang dikumpulkan",
    isi: "Hanya data yang diperlukan untuk menjalankan ujian: informasi akun (nama, NISN, peran), data akademik (mata pelajaran, kelas, soal), serta log aktivitas siswa selama ujian berupa waktu pengerjaan dan catatan pelanggaran.",
  },
  {
    judul: "Keamanan data",
    isi: "Kata sandi disimpan dalam bentuk hash satu arah di database PostgreSQL. Sesi login diamankan dengan token JWT.",
  },
  {
    judul: "Catatan pelanggaran",
    isi: "Catatan pelanggaran siswa hanya dapat dilihat oleh guru pembuat soal, admin sekolah, dan pengawas ujian yang bersangkutan.",
  },
  {
    judul: "Kendali data",
    isi: "Ujiin dipasang di server milik sekolah. Pengaturan penyimpanan dan penghapusan data sepenuhnya berada di tangan admin sekolah sebagai pemilik database.",
  },
];

export default function KebijakanPrivasiPage() {
  return (
    <DokumenHukum
      judul="Kebijakan privasi"
      pengantar="Cara Ujiin mengumpulkan, menyimpan, dan melindungi data sekolah."
      bagian={bagian}
    />
  );
}
