import Link from "next/link";
import { ChevronLeft } from "lucide-react";

type MonitoringHeaderProps = {
  examId: string;
  title: string;
  subjectName: string;
  classNames: string[];
};

/** Judul ujian, tautan berita acara, dan penanda sync langsung. */
export default function MonitoringHeader({
  examId,
  title,
  subjectName,
  classNames,
}: MonitoringHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
      <div>
        <Link prefetch={false}
          href="/guru/monitoring"
          className="text-xs font-bold text-gray-400 hover:text-teal-600 flex items-center gap-1 mb-3 w-fit px-2 py-1 bg-gray-50 rounded-md transition-colors"
        >
          <ChevronLeft size={14} /> KEMBALI
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 leading-tight">{title}</h1>
        <div className="flex items-center gap-2 mt-2 text-sm font-bold text-gray-500">
          <span className="text-teal-600">{subjectName}</span>
          <span>•</span>
          <span>{classNames.join(", ")}</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link prefetch={false}
          href={`/guru/monitoring/${examId}/berita-acara`}
          className="px-5 py-2.5 bg-white text-teal-700 rounded-xl border-2 border-teal-600 text-sm font-bold hover:bg-teal-50 transition-colors"
        >
          Berita Acara & Absen
        </Link>
        <div className="px-5 py-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 flex items-center gap-2 shadow-sm">
          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping absolute" />
          <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full relative" />
          <span className="text-sm font-bold ml-1">Live Sync</span>
        </div>
      </div>
    </div>
  );
}
