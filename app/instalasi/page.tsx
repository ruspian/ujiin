import DaftarLangkah from "@/components/layout/landing/DaftarLangkah";

const langkah = [
  {
    judul: "Clone Repository",
    isi: "Unduh source code Ujiin dari GitHub ke komputer lokal atau server Anda.",
    perintah:
      "git clone https://github.com/ruspian/ujiin.git\ncd ujiin\nnpm install",
  },
  {
    judul: "Konfigurasi Environment",
    isi: "Buat file .env di folder utama dan isi dengan kredensial database PostgreSQL (disarankan menggunakan Neon) dan konfigurasi Auth.",
    perintah:
      'DATABASE_URL="postgresql://user:password@neon.tech/db"\nAUTH_SECRET="buat_string_acak_disini"\nAUTH_URL="http://localhost:3000"',
  },
  {
    judul: "Migrasi Database (Prisma)",
    isi: "Sinkronkan skema aplikasi dengan database Anda agar semua tabel ujian dan pengguna otomatis dibuat.",
    perintah: "npx prisma generate\nnpx prisma migrate deploy",
  },
  {
    judul: "Jalankan Aplikasi",
    isi: "Jalankan mode pengembangan secara lokal. Aplikasi siap diakses melalui browser.",
    perintah: "npm run dev",
  },
  {
    judul: "Deploy ke Vercel (opsional)",
    isi: "Ubah Build Command di Vercel agar database terhubung dengan benar.",
    perintah: "prisma generate && prisma migrate deploy && next build",
  },
];

export default function InstalasiPage() {
  return (
    <DaftarLangkah
      judul="Cara instalasi Ujiin"
      pengantar="Langkah memasang Ujiin di server sekolah atau di platform cloud seperti Vercel. Kebutuhan: Node.js 18 atau lebih baru, database PostgreSQL (disarankan Neon), dan akun GitHub dan Vercel untuk deployment publik."
      langkah={langkah}
      tautan={[{ href: "/", label: "Beranda" }]}
    />
  );
}
