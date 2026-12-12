import type { Attempt, Student } from "@prisma/client";

/** Heartbeat siswa tiap 60 detik: lewat 150 detik tanpa kabar = terputus. */
// harus lebih dari 2x interval heartbeat (60 dtk) supaya 1 heartbeat telat tidak langsung "terputus"
export const OFFLINE_AFTER_MS = 150_000;

export type MonitoringRow = {
  student: Student;
  attempt: Attempt | null;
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
  students: Student[],
  attempts: Attempt[],
  nowMs: number,
): MonitoringRow[] =>
  students.map((student) => {
    const attempt = attempts.find((a) => a.studentId === student.id) ?? null;
    const lastSeenMs = attempt?.lastSeenAt?.getTime() ?? null;
    const isOngoing = attempt?.status === "ONGOING";
    const silentSec =
      isOngoing && lastSeenMs !== null
        ? Math.max(0, Math.floor((nowMs - lastSeenMs) / 1000))
        : null;
    const isOffline = isOngoing && (lastSeenMs === null || nowMs - lastSeenMs > OFFLINE_AFTER_MS);
    return { student, attempt, isOngoing, isOffline, silentSec };
  });

/** Siswa yang perlu perhatian pengawas tampil paling atas. */
const attentionPriority = (row: MonitoringRow): number => {
  if (row.attempt?.status === "CHEATED") return 1;
  if (row.isOngoing && row.isOffline) return 0;
  if (row.isOngoing && (row.attempt?.violationCount ?? 0) > 0) return 2;
  if (row.isOngoing) return 3;
  if (!row.attempt) return 4;
  return 5;
};

export const sortByAttention = (rows: MonitoringRow[]): MonitoringRow[] =>
  [...rows].sort(
    (a, b) =>
      attentionPriority(a) - attentionPriority(b) ||
      (b.attempt?.violationCount ?? 0) - (a.attempt?.violationCount ?? 0) ||
      a.student.name.localeCompare(b.student.name),
  );

export const buildMonitoringStats = (
  totalPeserta: number,
  attempts: Attempt[],
  rows: MonitoringRow[],
): MonitoringStats => {
  const count = (status: Attempt["status"]) => attempts.filter((a) => a.status === status).length;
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
