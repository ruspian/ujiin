import Link from "next/link";

const faqs = [
  {
    question: "Apa itu Ujiin?",
    answer:
      "Aplikasi ujian berbasis komputer (CBT) untuk sekolah. Guru menyusun soal dan jadwal, siswa mengerjakan lewat browser atau aplikasi Android.",
  },
  {
    question: "Perlu server mahal?",
    answer:
      "Tidak. Ujiin bisa dipasang di layanan cloud seperti Vercel dengan database serverless, atau di server lokal sekolah.",
  },
  {
    question: "Bagaimana kalau internet siswa putus saat ujian?",
    answer:
      "Setiap jawaban langsung disimpan ke database. Siswa tinggal memuat ulang halaman atau masuk lagi dan melanjutkan tanpa kehilangan jawaban.",
  },
  {
    question: "Apakah siswa bisa membuka Google saat ujian?",
    answer:
      "Sulit. Keluar dari layar penuh, membuka tab baru, atau pindah aplikasi langsung tercatat sebagai pelanggaran dan muncul di layar pengawas.",
  },
  {
    question: "Bisakah soal memuat gambar dan tabel?",
    answer:
      "Bisa. Editor soal mendukung teks kaya, jadi gambar, tabel, dan format teks bisa dipakai di pertanyaan maupun pilihan jawaban.",
  },
  {
    question: "Kapan nilai keluar?",
    answer:
      "Pilihan ganda dan menjodohkan dinilai begitu siswa mengumpulkan. Esai dinilai guru lewat halaman Penilaian.",
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="mx-auto max-w-3xl px-6 pt-16 lg:px-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
          Pertanyaan umum
        </h1>

        <div className="mt-10 divide-y divide-gray-200 border-y border-gray-200">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="cursor-pointer list-none font-medium text-gray-900 marker:hidden focus-visible:outline-2 focus-visible:outline-teal-700">
                <span className="flex items-center justify-between gap-4">
                  {faq.question}
                  <span
                    aria-hidden
                    className="text-gray-400 transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-3 leading-7 text-gray-600">{faq.answer}</p>
            </details>
          ))}
        </div>

        <p className="mt-10 text-sm text-gray-600">
          Pertanyaan lain? Kirim ke{" "}
          <a
            href="mailto:support@ujiin.com"
            className="font-medium text-teal-700 underline underline-offset-2"
          >
            support@ujiin.com
          </a>
          , atau kembali ke{" "}
          <Link href="/" className="font-medium text-teal-700 underline underline-offset-2">
            beranda
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
