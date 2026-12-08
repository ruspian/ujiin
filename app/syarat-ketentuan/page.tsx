import DokumenHukum from "@/components/layout/landing/DokumenHukum";

const bagian = [
  {
    judul: "Ketentuan penggunaan",
    isi: "Dengan menggunakan Ujiin, sekolah, guru, dan siswa setuju mematuhi aturan akademik yang berlaku. Platform ini tidak boleh digunakan untuk memanipulasi nilai, memalsukan data, atau menyerang infrastruktur server.",
  },
  {
    judul: "Hak cipta",
    isi: "Ujiin dikembangkan secara independen. Desain antarmuka, arsitektur database, dan kode sumber dilindungi hak cipta. Penggunaan komersial atau oleh instansi memerlukan izin tertulis dari pengembang.",
  },
  {
    judul: "Batasan tanggung jawab",
    isi: "Ujiin disediakan apa adanya. Pengembang tidak bertanggung jawab atas kehilangan data akibat pengelolaan server sekolah, gangguan penyedia hosting pihak ketiga (Vercel, Neon), atau kebocoran token ujian.",
  },
  {
    judul: "Perubahan ketentuan",
    isi: "Syarat dan ketentuan dapat berubah mengikuti pembaruan fitur dan lisensi aplikasi.",
  },
];

export default function SyaratKetentuanPage() {
  return (
    <DokumenHukum
      judul="Syarat dan ketentuan"
      pengantar="Baca ketentuan ini sebelum menggunakan Ujiin di sekolah Anda."
      bagian={bagian}
    />
  );
}
