import Link from "next/link";
import { FileText } from "lucide-react";
import { formatDateTime } from "@/lib/formatDateTime";

type FinishedExam = {
  id: string;
  title: string;
  endTime: Date;
  subject: { name: string };
  classes: { name: string }[];
};

/** Jadwal yang sudah selesai: berita acara dan daftar hadir tetap bisa dibuka dan diunduh. */
export default function FinishedExamList({ exams }: { exams: FinishedExam[] }) {
  if (exams.length === 0) return null;

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-gray-900">Jadwal Selesai</h2>
        <p className="text-sm text-gray-500">
          Berita acara dan daftar hadir tetap bisa dilengkapi dan diunduh (30 hari terakhir).
        </p>
      </div>
      <ul className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white shadow-sm">
        {exams.map((exam) => (
          <li key={exam.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-gray-900">{exam.title}</p>
              <p className="text-xs text-gray-500">
                {exam.subject.name} • {exam.classes.map((c) => c.name).join(", ")} • selesai{" "}
                {formatDateTime(exam.endTime)}
              </p>
            </div>
            <Link prefetch={false}
              href={`/guru/monitoring/${exam.id}/berita-acara`}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-teal-600 px-4 py-2 text-sm font-bold text-teal-700 hover:bg-teal-50"
            >
              <FileText size={16} /> Berita Acara & Absen
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
