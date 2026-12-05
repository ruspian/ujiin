import { auth } from "@/lib/auth";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import DownloadAplikasi from "@/components/layout/DownloadAplikasi";

const keunggulan = [
  {
    judul: "Ringan saat ramai",
    isi: "Ribuan siswa bisa ujian bersamaan tanpa lemot.",
  },
  {
    judul: "Pelanggaran tercatat",
    isi: "Pindah tab atau keluar dari ujian langsung masuk log.",
  },
  {
    judul: "Data milik sekolah",
    isi: "Dipasang di server sekolah, tidak tercampur sekolah lain.",
  },
];

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="py-20 sm:py-28">
      <div className="mx-auto max-w-5xl px-6 text-center lg:px-8">
        <h1 className="mx-auto max-w-2xl text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
          Platform ujian berbasis komputer untuk sekolah dan madrasah.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-gray-600">
          Guru menyusun soal dan jadwal, pengawas memantau langsung, siswa mengerjakan dari komputer atau HP.
        </p>

        {!session?.user && (
          <div className="mt-8">
            <Link
              href="/login-siswa"
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-6 py-3 font-medium text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Masuk ujian <ArrowRight size={18} />
            </Link>
          </div>
        )}

        <dl className="mt-20 grid gap-x-10 text-center gap-y-8 border-t border-gray-200 pt-10 sm:grid-cols-3">
          {keunggulan.map((k) => (
            <div key={k.judul}>
              <dt className="font-semibold text-gray-900">{k.judul}</dt>
              <dd className="mt-1.5 text-sm leading-6 text-gray-600">{k.isi}</dd>
            </div>
          ))}
        </dl>

        <DownloadAplikasi />
      </div>
    </div>
  );
}
