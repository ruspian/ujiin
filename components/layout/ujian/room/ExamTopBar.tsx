import { CheckCircle2, LayoutGrid, Loader2, Timer, Wifi, WifiOff } from "lucide-react";
import { formatTime } from "@/lib/exam-room";

type SyncState = "saving" | "pending" | string;
type Connection = "online" | "unstable" | string;

type ExamTopBarProps = {
  subjectName: string;
  examName: string;
  syncState: SyncState;
  isOnline: boolean;
  connection: Connection;
  timeLeft: number;
  isSubmitting: boolean;
  onFinish: () => void;
};

const CRITICAL_SECONDS = 300;

const connectionView = (isOnline: boolean, connection: Connection) => {
  if (!isOnline) {
    return {
      label: "Offline",
      title: "Koneksi Terputus",
      className: "bg-red-100 text-red-600 border border-red-200 animate-pulse",
    };
  }
  if (connection === "unstable") {
    return {
      label: "Tidak stabil",
      title: "Jaringan tidak stabil",
      className: "bg-amber-50 text-amber-700 border border-amber-200",
    };
  }
  return {
    label: "Online",
    title: "Internet Stabil",
    className: "bg-emerald-50 text-emerald-600 border border-emerald-100",
  };
};

/** Bilah atas: mapel, status simpan, koneksi, sisa waktu, tombol selesai. */
export default function ExamTopBar({
  subjectName,
  examName,
  syncState,
  isOnline,
  connection,
  timeLeft,
  isSubmitting,
  onFinish,
}: ExamTopBarProps) {
  const isTimeCritical = timeLeft > 0 && timeLeft <= CRITICAL_SECONDS;
  const conn = connectionView(isOnline, connection);

  return (
    <div className="h-16 bg-white border-b border-gray-200 px-4 md:px-6 flex items-center justify-between shadow-sm shrink-0 z-10">
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex bg-blue-600 text-white p-2 rounded-lg">
          <LayoutGrid size={20} />
        </div>
        <div>
          <h2 className="text-sm font-bold text-gray-900 leading-none line-clamp-1">
            {subjectName}
          </h2>
          <p className="text-xs text-gray-500 mt-1 font-bold flex items-center gap-2">
            {examName}
            {syncState === "saving" && (
              <span className="text-blue-500 animate-pulse">Menyimpan...</span>
            )}
            {syncState === "pending" && (
              <span className="text-amber-600">Tersimpan di HP · menunggu sinyal</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-colors shadow-sm ${conn.className}`}
          title={conn.title}
        >
          {isOnline && connection === "online" ? <Wifi size={16} /> : <WifiOff size={16} />}
          <span className="hidden sm:inline">{conn.label}</span>
        </div>

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold font-mono transition-colors ${
            isTimeCritical ? "bg-red-100 text-red-600 animate-pulse" : "bg-gray-100 text-gray-700"
          }`}
        >
          <Timer size={18} className={isTimeCritical ? "text-red-500" : "text-gray-500"} />
          {timeLeft > 0 ? formatTime(timeLeft) : "WAKTU HABIS"}
        </div>

        <button
          onClick={onFinish}
          disabled={isSubmitting || timeLeft <= 0}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <span className="hidden sm:inline">
            {isSubmitting ? "Mengumpulkan..." : "Selesai Ujian"}
          </span>
        </button>
      </div>
    </div>
  );
}
