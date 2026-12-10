import { WifiOff } from "lucide-react";
import ConfirmActionButton from "@/components/ui/ConfirmActionButton";
import { bebaskanLoginSiswa, resetSesiSiswa } from "@/actions/monitoring";
import { TambahWaktu } from "@/components/layout/monitoring/MonitoringTools";
import { summarizeViolationLogs, type MonitoringRow } from "@/lib/monitoring-rows";

const Dash = () => <span className="text-xs text-gray-300 font-bold">-</span>;

const formatSilence = (sec: number) =>
  sec >= 60 ? `${Math.floor(sec / 60)} mnt` : `${sec} dtk`;

const rowTone = (row: MonitoringRow) =>
  row.isOffline
    ? "bg-amber-50/70"
    : row.attempt?.status === "CHEATED"
      ? "bg-red-50/60"
      : "hover:bg-gray-50/50";

const ConnectionCell = ({ row }: { row: MonitoringRow }) => {
  if (!row.isOngoing) return <Dash />;
  if (!row.isOffline) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        Online
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
      <WifiOff size={14} />
      Terputus
      {row.silentSec !== null && ` ${formatSilence(row.silentSec)}`}
    </span>
  );
};

const ViolationCell = ({ row, lastLog }: { row: MonitoringRow; lastLog: string }) => {
  if (!row.attempt) return <Dash />;
  const count = row.attempt.violationCount;
  return (
    <div className="flex items-center gap-2">
      <div
        className={`w-2 h-2 rounded-full ${count >= 3 ? "bg-red-500 animate-pulse" : count > 0 ? "bg-orange-400" : "bg-gray-200"}`}
      />
      <span
        className={`text-xs font-bold ${count >= 3 ? "text-red-600" : count > 0 ? "text-orange-600" : "text-gray-400"}`}
      >
        {count} Kali
      </span>
      {lastLog && (
        <span
          className="text-xs text-gray-400 font-medium max-w-56 wrap-break-word leading-snug"
          title={lastLog}
        >
          {lastLog}
        </span>
      )}
    </div>
  );
};

const ExamStatusBadge = ({ row }: { row: MonitoringRow }) => {
  if (!row.attempt) {
    return (
      <span className="px-3 py-1.5 rounded-lg text-xs font-bold border shadow-sm bg-gray-50 border-gray-200 text-gray-500">
        BELUM MULAI
      </span>
    );
  }
  const { status } = row.attempt;
  const tone =
    status === "SUBMITTED"
      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
      : status === "CHEATED"
        ? "bg-red-50 border-red-200 text-red-700"
        : "bg-blue-50 border-blue-200 text-blue-700";
  return (
    <span className={`px-3 py-1.5 rounded-lg text-xs font-bold border shadow-sm ${tone}`}>
      {status === "ONGOING" ? "Aktif" : status}
    </span>
  );
};

type StudentStatusRowProps = { examId: string; row: MonitoringRow; number: number };

/** Satu baris siswa: status, koneksi, pelanggaran, dan aksi pengawas. */
export default function StudentStatusRow({ examId, row, number }: StudentStatusRowProps) {
  const { hasMultiLogin, lastLog } = summarizeViolationLogs(row.attempt?.violationLogs);

  return (
    <tr className={`transition-colors ${rowTone(row)}`}>
      <td className="px-6 py-4 text-xs font-bold text-gray-400">{number}</td>
      <td className="px-6 py-4">
        <p className="font-bold text-gray-900 text-sm">{row.student.name}</p>
        <p className="text-xs text-gray-400 font-medium mt-0.5">{row.student.nisn}</p>
        {hasMultiLogin && (
          <span className="mt-1 inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-[11px] font-bold text-purple-700">
            Login ganda terdeteksi
          </span>
        )}
      </td>

      <td className="px-6 py-4 text-xs text-gray-600 font-bold">
        {row.attempt
          ? row.attempt.startTime.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })
          : "-"}
      </td>

      <td className="px-6 py-4">
        <ConnectionCell row={row} />
      </td>

      <td className="px-6 py-4">
        <ViolationCell row={row} lastLog={lastLog} />
      </td>

      <td className="px-6 py-4 text-center">
        <ExamStatusBadge row={row} />
      </td>

      <td className="px-6 py-4 text-right">
        {row.isOngoing && (
          <div className="mb-2 flex justify-end">
            <TambahWaktu examId={examId} studentId={row.student.id} label="+ Waktu" compact />
          </div>
        )}
        {hasMultiLogin && (
          <div className="mb-2">
            <ConfirmActionButton
              action={bebaskanLoginSiswa}
              fields={{ examId, studentId: row.student.id }}
              confirm={{
                title: `Bebaskan login ${row.student.name}?`,
                message: "Sesi login lama dilepas supaya siswa bisa login di perangkat lain.",
                confirmLabel: "Ya, bebaskan",
                tone: "warning",
              }}
              title="Lepas sesi login lama supaya siswa bisa login di perangkat lain"
              className="text-xs font-bold text-purple-700 hover:bg-purple-50 px-3 py-2 rounded-xl border border-purple-100 transition-all active:scale-95 tracking-tighter"
            >
              Bebaskan Login
            </ConfirmActionButton>
          </div>
        )}
        {row.attempt ? (
          <ConfirmActionButton
            action={resetSesiSiswa}
            fields={{ examId, studentId: row.student.id }}
            confirm={{
              title: `Reset sesi ${row.student.name}?`,
              message:
                row.attempt.status === "SUBMITTED"
                  ? "Siswa ini SUDAH mengumpulkan jawaban. Sesinya akan dibuka lagi dan ia bisa mengerjakan ulang selama jadwal masih berjalan."
                  : "Sesi dibuka kembali dan catatan pelanggaran siswa dihapus. Jawaban dan sisa waktu tetap.",
              confirmLabel: "Ya, reset sesi",
              tone: "danger",
            }}
            title="Gunakan ini jika siswa error/keluar sendiri"
            pendingText="Mereset..."
            className="text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-xl border border-red-100 transition-all active:scale-95 tracking-tighter"
          >
            Reset Sesi
          </ConfirmActionButton>
        ) : (
          <span className="text-xs font-bold text-gray-300 italic">Belum Ada Sesi</span>
        )}
      </td>
    </tr>
  );
}
