"use client";

import { Clock } from "lucide-react";
import type { MonitoringRowView } from "@/lib/monitoring-rows";
import StudentStatusRow from "./StudentStatusRow";

const COLUMNS = [
  { label: "No", className: "" },
  { label: "Nama Siswa", className: "" },
  { label: "Waktu Mulai", className: "" },
  { label: "Koneksi", className: "" },
  { label: "Pelanggaran", className: "" },
  { label: "Status Ujian", className: "text-center" },
  { label: "Opsi", className: "text-right" },
];

type StudentStatusTableProps = { examId: string; rows: MonitoringRowView[] };

/** Tabel absensi dan status ujian seluruh siswa, yang perlu perhatian di atas. */
export default function StudentStatusTable({ examId, rows }: StudentStatusTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
          Absensi & Status Kelas
        </h3>
        <span className="text-xs font-bold text-gray-400 flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
          <Clock size={12} /> Auto-Sync Aktif
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead>
            <tr className="text-xs font-bold text-gray-400 border-b border-gray-100">
              {COLUMNS.map((col) => (
                <th key={col.label} className={`px-6 py-4 ${col.className}`.trim()}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map((row, index) => (
              <StudentStatusRow key={row.studentId} examId={examId} row={row} number={index + 1} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
