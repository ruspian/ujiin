import type { Attempt, Student } from "@prisma/client";
import { getExamTiming } from "@/lib/exam-timing";

/** Kolom siswa yang dibutuhkan halaman Monitoring (tanpa password, QR, dll). */
export type MonitoringStudent = Pick<Student, "id" | "name" | "nisn">;

/** Kolom percobaan yang dibutuhkan Monitoring (tanpa jawaban dan nilai esai yang besar). */
export type MonitoringAttempt = Pick<
  Attempt,
  "studentId" | "status" | "startTime" | "lastSeenAt" | "violationCount" | "violationLogs"
>;

/**
 * Tanpa heartbeat selama 2,5x interval = terputus (bawaan: 60 dtk -> 150 dtk). Lebih dari 2x
 * supaya 1 heartbeat telat tidak langsung dianggap putus. Interval diatur lewat HEARTBEAT_MS.
 */
export const OFFLINE_AFTER_MS = getExamTiming().offlineAfterMs;

export type MonitoringRow = {
  student: MonitoringStudent;
  attempt: MonitoringAttempt | null;
  isOngoing: boolean;
  isOffline: boolean;
  /** Detik sejak kabar terakhir; hanya untuk siswa yang sedang mengerjakan. */
  silentSec: number | null;
};

export type MonitoringStats = {
  belumMulai: number;
  sedangMengerjakan: number;
  sudahSubmit: number;
  bermasalah: number;
  terputus: number;
};

export const buildMonitoringRows = (
  students: MonitoringStudent[],
  attempts: MonitoringAttempt[],
  nowMs: number,
): MonitoringRow[] => {
  const attemptByStudent = new Map(attempts.map((a) => [a.studentId, a]));
  return students.map((student) => {
    const attempt = attemptByStudent.get(student.id) ?? null;
    const lastSeenMs = attempt?.lastSeenAt?.getTime() ?? null;
    const isOngoing = attempt?.status === "ONGOING";
    const silentSec =
      isOngoing && lastSeenMs !== null
        ? Math.max(0, Math.floor((nowMs - lastSeenMs) / 1000))
        : null;
    const isOffline = isOngoing && (lastSeenMs === null || nowMs - lastSeenMs > OFFLINE_AFTER_MS);
    return { student, attempt, isOngoing, isOffline, silentSec };
  });
};

/** Siswa yang perlu perhatian pengawas tampil paling atas. */
const attentionPriority = (row: MonitoringRow): number => {
  if (row.attempt?.status === "CHEATED") return 1;
  if (row.isOngoing && row.isOffline) return 0;
  if (row.isOngoing && (row.attempt?.violationCount ?? 0) > 0) return 2;
  if (row.isOngoing) return 3;
  if (!row.attempt) return 4;
  return 5;
};

/** Satu Collator dipakai ulang: localeCompare per pasangan membuat Collator baru tiap panggilan dan sangat mahal untuk ribuan baris. */
export const compareNames = new Intl.Collator().compare;

export const sortByAttention = (rows: MonitoringRow[]): MonitoringRow[] =>
  [...rows].sort(
    (a, b) =>
      attentionPriority(a) - attentionPriority(b) ||
      (b.attempt?.violationCount ?? 0) - (a.attempt?.violationCount ?? 0) ||
      compareNames(a.student.name, b.student.name),
  );

export const buildMonitoringStats = (
  totalPeserta: number,
  attempts: MonitoringAttempt[],
  rows: MonitoringRow[],
): MonitoringStats => {
  const count = (status: MonitoringAttempt["status"]) => attempts.filter((a) => a.status === status).length;
  const sudahSubmit = count("SUBMITTED");
  const sedangMengerjakan = count("ONGOING");
  return {
    sudahSubmit,
    sedangMengerjakan,
    belumMulai: totalPeserta - (sudahSubmit + sedangMengerjakan + count("CHEATED")),
    bermasalah: attempts.filter((a) => a.violationCount > 0).length,
    terputus: rows.filter((r) => r.isOffline).length,
  };
};

/**
 * Baris siap kirim ke browser: hanya data yang ditampilkan, tanpa log mentah.
 * Tabel Monitoring dirender di browser pengawas (bukan di server) supaya refresh
 * tiap 5 detik tidak membebani CPU server dengan ratusan baris markup.
 */
export type MonitoringRowView = {
  studentId: string;
  name: string;
  nisn: string;
  /** Jam mulai yang sudah diformat, atau null bila belum mulai. */
  startTime: string | null;
  status: MonitoringAttempt["status"] | null;
  violationCount: number;
  lastLog: string;
  hasMultiLogin: boolean;
  isOngoing: boolean;
  isOffline: boolean;
  silentSec: number | null;
};

/** Satu formatter dipakai ulang; toLocaleTimeString membuat formatter baru tiap baris. */
const startTimeFormat = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export const toRowView = (row: MonitoringRow): MonitoringRowView => {
  const { hasMultiLogin, lastLog } = summarizeViolationLogs(row.attempt?.violationLogs);
  return {
    studentId: row.student.id,
    name: row.student.name,
    nisn: row.student.nisn,
    startTime: row.attempt
      ? startTimeFormat.format(row.attempt.startTime)
      : null,
    status: row.attempt?.status ?? null,
    violationCount: row.attempt?.violationCount ?? 0,
    lastLog,
    hasMultiLogin,
    isOngoing: row.isOngoing,
    isOffline: row.isOffline,
    silentSec: row.silentSec,
  };
};

type ViolationLog = { jenis?: string; action?: string };

/** Ringkasan log pelanggaran: ada login ganda? dan keterangan terakhir. */
export const summarizeViolationLogs = (
  violationLogs: unknown,
): { hasMultiLogin: boolean; lastLog: string } => {
  const logs = Array.isArray(violationLogs) ? (violationLogs as ViolationLog[]) : [];
  const last = logs[logs.length - 1];
  return {
    hasMultiLogin: logs.some((l) => (l.jenis ?? "").includes("login ganda")),
    lastLog: last?.jenis ?? last?.action ?? "",
  };
};

/**
 * Pemantauan boleh berhenti: tak ada siswa yang sedang mengerjakan, dan waktu ujian
 * sudah lewat atau semua siswa sudah menyelesaikannya. Selama jendela ujian masih
 * terbuka dan ada siswa yang belum mulai, pemantauan terus berjalan.
 */
export const isMonitoringFinished = (
  rows: MonitoringRow[],
  endTimeMs: number,
  nowMs: number,
): boolean => {
  if (rows.some((row) => row.isOngoing)) return false;
  const everyoneDone =
    rows.length > 0 && rows.every((row) => row.attempt && row.attempt.status !== "ONGOING");
  return endTimeMs <= nowMs || everyoneDone;
};
