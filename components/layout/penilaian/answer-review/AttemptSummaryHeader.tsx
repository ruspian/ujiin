import Link from "next/link";
import { Award, ChevronLeft, FileText } from "lucide-react";
import DocActionButtons from "@/components/layout/penilaian/DocActionButtons";
import type { DocBlock } from "@/lib/report-doc";

const STATUS_STYLE: Record<string, string> = {
  CHEATED: "bg-red-50 text-red-600 border-red-200",
  SUBMITTED: "bg-emerald-50 text-emerald-700 border-emerald-200",
};
const STATUS_DEFAULT = "bg-yellow-50 text-yellow-700 border-yellow-200";

type AttemptSummaryHeaderProps = {
  backHref: string;
  studentName: string;
  nisn: string;
  examTitle: string;
  status: string;
  score: number | null;
  blocks: DocBlock[];
};

/** Kepala halaman: identitas siswa, status, skor, dan tombol unduh. */
export default function AttemptSummaryHeader({
  backHref,
  studentName,
  nisn,
  examTitle,
  status,
  score,
  blocks,
}: AttemptSummaryHeaderProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-sm">
      <Link prefetch={false}
        href={backHref}
        className="inline-flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-blue-600 transition-colors mb-6"
      >
        <ChevronLeft size={16} /> Kembali ke Daftar Peserta
      </Link>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <FileText size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 leading-tight">{studentName}</h1>
            <p className="text-sm font-bold text-gray-500 mt-1">NISN: {nisn}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-bold border border-gray-200">
                {examTitle}
              </span>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold border ${STATUS_STYLE[status] ?? STATUS_DEFAULT}`}
              >
                Status: {status}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-3 md:items-end">
          <DocActionButtons
            blocks={blocks}
            title={`Hasil ${studentName} - ${examTitle}`}
            fileName={`Hasil_${studentName}_${examTitle}`}
          />
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl text-center min-w-35">
            <p className="text-xs font-bold text-blue-500 mb-1 flex items-center justify-center gap-1">
              <Award size={14} /> Total Skor
            </p>
            <p className="text-3xl font-bold text-blue-700">
              {score !== null ? Math.round(score) : "-"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
