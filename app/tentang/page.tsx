import Link from "next/link";

const teknologi = [
  { name: "Next.js dan React", note: "Antarmuka web" },
  { name: "Tailwind CSS", note: "Gaya tampilan" },
  { name: "Prisma dan PostgreSQL", note: "Database" },
  { name: "NextAuth.js", note: "Login dan sesi" },
];

export default function TentangPage() {
  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="mx-auto max-w-3xl px-6 pt-16 lg:px-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
          Tentang Ujiin
        </h1>

        <div className="mt-8 space-y-4 leading-8 text-gray-600">
          <p>
            Ujiin dibuat karena platform ujian berbasis komputer sering berat,
            mahal, atau sulit dipasang di sekolah kecil.
          </p>
          <p>
            Guru bisa menyusun soal dengan mudah. Siswa bisa mengerjakan ujian
            tanpa takut jawaban hilang saat koneksi putus.
          </p>
        </div>

        <h2 className="mt-14 text-lg font-semibold text-gray-900">
          Dibangun dengan
        </h2>
        <ul className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
          {teknologi.map((t) => (
            <li key={t.name} className="flex justify-between py-3 text-sm">
              <span className="font-medium text-gray-900">{t.name}</span>
              <span className="text-gray-500">{t.note}</span>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Beranda
          </Link>
          <a
            href="https://github.com/ruspian/ujiin"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
          >
            Source code
          </a>
        </div>
      </div>
    </div>
  );
}
