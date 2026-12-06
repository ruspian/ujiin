import Link from "next/link";

const fiturList = [
  {
    title: "Deteksi pelanggaran",
    description:
      "Siswa yang pindah tab atau membuka aplikasi lain tercatat otomatis di log.",
  },
  {
    title: "Banyak jenis soal",
    description:
      "Pilihan ganda, PG kompleks, menjodohkan, dan esai dengan teks kaya dan gambar.",
  },
  {
    title: "Penilaian otomatis dan manual",
    description:
      "Pilihan ganda dan menjodohkan dinilai sistem. Esai dikoreksi guru di lembar khusus.",
  },
  {
    title: "Timer dari server",
    description:
      "Sisa waktu dihitung server, jadi mengubah jam di perangkat tidak berpengaruh.",
  },
  {
    title: "Satu jadwal, banyak kelas",
    description:
      "Jadwal dibagikan ke beberapa kelas sekaligus dan dikunci dengan token.",
  },
  {
    title: "Pantauan langsung",
    description:
      "Pengawas melihat progres siswa saat ujian. Nilai akhir bisa diekspor ke Excel.",
  },
];

export default function FiturUtamaPage() {
  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="mx-auto max-w-5xl px-6 pt-16 lg:px-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
          Fitur
        </h1>

        <ul className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
          {fiturList.map((fitur) => (
            <li
              key={fitur.title}
              className="grid gap-1 py-5 sm:grid-cols-[18rem_1fr] sm:gap-8"
            >
              <h2 className="font-semibold text-gray-900">{fitur.title}</h2>
              <p className="leading-7 text-gray-600">{fitur.description}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
          >
            Masuk sebagai guru
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
