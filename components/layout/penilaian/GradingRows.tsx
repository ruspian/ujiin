"use client";

import Link from "next/link";
import { CheckCircle2, Clock, AlertTriangle, XCircle, FileEdit, Eye } from "lucide-react";

export type GradingRowView = {
  id: string;
  name: string;
  nisn: string;
  attemptId: string | null;
  status: "ONGOING" | "SUBMITTED" | "CHEATED" | null;
  score: number | null;
};

type Props = { subjectId: string; examId: string; rows: GradingRowView[] };

const BADGE = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border";

const StatusBadge = ({ status }: { status: GradingRowView["status"] }) => {
  if (status === "ONGOING") {
    return (
      <span className={`${BADGE} bg-yellow-50 text-yellow-700 border-yellow-200 animate-pulse`}>
        <Clock size={12} /> MENGERJAKAN
      </span>
    );
  }
  if (status === "CHEATED") {
    return (
      <span className={`${BADGE} bg-red-50 text-red-600 border-red-200`}>
        <AlertTriangle size={12} /> DISKUALIFIKASI
      </span>
    );
  }
  if (status === "SUBMITTED") {
    return (
      <span className={`${BADGE} bg-emerald-50 text-emerald-700 border-emerald-200`}>
        <CheckCircle2 size={12} /> SELESAI
      </span>
    );
  }
  return (
    <span className={`${BADGE} bg-gray-100 text-gray-600 border-gray-200`}>
      <XCircle size={12} /> BELUM MULAI
    </span>
  );
};

const DISABLED_BTN =
  "inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-400 rounded-xl text-xs font-bold cursor-not-allowed";

const Actions = ({ row, subjectId, examId }: { row: GradingRowView; subjectId: string; examId: string }) => {
  const canGrade = row.attemptId && (row.status === "SUBMITTED" || row.status === "CHEATED");
  if (!canGrade) {
    return (
      <>
        <button disabled className={DISABLED_BTN}>
          <Eye size={14} /> Lihat
        </button>
        <button disabled className={DISABLED_BTN}>
          <FileEdit size={14} /> Koreksi
        </button>
      </>
    );
  }
  const base = `/guru/penilaian/${subjectId}/${examId}/${row.attemptId}`;
  return (
    <>
      {/* prefetch dimatikan: tiap tautan terlihat sebelumnya memicu satu request server per siswa */}
      <Link
        href={`${base}/view`}
        prefetch={false}
        className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold transition-all shadow-sm"
        title="Lihat lembar jawaban siswa"
      >
        <Eye size={14} /> Lihat
      </Link>
      <Link
        href={base}
        prefetch={false}
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
      >
        <FileEdit size={14} /> Koreksi
      </Link>
    </>
  );
};

/** Baris tabel siswa pada halaman koreksi; dirender di browser supaya server hanya mengirim data ringkas. */
export default function GradingRows({ subjectId, examId, rows }: Props) {
  return (
    <>
      {rows.map((row, index) => (
        <tr key={row.id} className="hover:bg-gray-50/50 transition-colors">
          <td className="px-6 py-4 text-sm font-medium text-gray-500">{index + 1}</td>
          <td className="px-6 py-4">
            <p className="text-sm font-bold text-gray-900">{row.name}</p>
          </td>
          <td className="px-6 py-4 text-sm font-medium text-gray-500">{row.nisn}</td>
          <td className="px-6 py-4 text-center">
            <StatusBadge status={row.status} />
          </td>
          <td className="px-6 py-4 text-center">
            <span className={`text-sm font-bold ${row.score !== null ? "text-blue-600" : "text-gray-400"}`}>
              {row.score !== null ? Math.round(row.score) : "-"}
            </span>
          </td>
          <td className="px-6 py-4 text-center">
            <div className="flex items-center justify-center gap-2">
              <Actions row={row} subjectId={subjectId} examId={examId} />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}
