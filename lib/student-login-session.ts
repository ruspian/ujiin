import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { signStudentSession } from "@/lib/student-session";

/** Sesi dianggap masih dipakai bila ada aktivitas dalam rentang ini. */
export const SESSION_ALIVE_MS = 3 * 60_000;
/** Sentuhan aktivitas dibatasi supaya tidak menulis ke database tiap request. */
export const SESSION_TOUCH_MS = 60_000;

export const MULTI_LOGIN_MESSAGE =
  "Akun ini sedang dipakai di perangkat lain. Login ditolak. Minta pengawas membebaskan akun, atau tunggu 3 menit setelah perangkat lain berhenti dipakai.";

const MULTI_LOGIN_LOG = "Percobaan login ganda ditolak (akun dipakai di perangkat lain)";
const LOG_DEDUPE_MS = 60_000;

type LogEntry = { waktu: string; jenis: string; sumber?: string };

const asLogs = (v: unknown): LogEntry[] =>
  Array.isArray(v) ? (v as LogEntry[]) : [];

/** Catat percobaan login ganda ke ujian siswa yang sedang berjalan (tampil di monitoring pengawas). */
async function logMultiLoginAttempt(
  attempts: { id: string; violationLogs: unknown }[],
  now: Date,
) {
  for (const a of attempts) {
    const logs = asLogs(a.violationLogs);
    const last = logs[logs.length - 1];
    if (
      last?.jenis === MULTI_LOGIN_LOG &&
      now.getTime() - new Date(last.waktu).getTime() < LOG_DEDUPE_MS
    ) {
      continue;
    }
    await prisma.attempt.update({
      where: { id: a.id },
      data: {
        violationLogs: [
          ...logs,
          { waktu: now.toISOString(), jenis: MULTI_LOGIN_LOG, sumber: "server" },
        ] as object,
      },
    });
  }
}

export type StartSessionResult =
  | { ok: true; token: string }
  | { ok: false; message: string };

/**
 * Memulai sesi login siswa. Bila akun masih dipakai di perangkat lain
 * (sesi aktif), login baru DITOLAK dan kejadiannya dicatat di monitoring.
 */
export async function startStudentSession(
  studentId: string,
): Promise<StartSessionResult> {
  const now = new Date();
  const current = await prisma.student.findUnique({
    where: { id: studentId },
    select: {
      sessionId: true,
      sessionSeenAt: true,
      attempts: {
        where: { status: "ONGOING" },
        select: { id: true, lastSeenAt: true, violationLogs: true },
      },
    },
  });
  if (!current) return { ok: false, message: "Akun tidak ditemukan." };

  if (current.sessionId) {
    const seen = [
      current.sessionSeenAt?.getTime() ?? 0,
      ...current.attempts.map((a) => a.lastSeenAt?.getTime() ?? 0),
    ];
    if (now.getTime() - Math.max(...seen) < SESSION_ALIVE_MS) {
      await logMultiLoginAttempt(current.attempts, now);
      return { ok: false, message: MULTI_LOGIN_MESSAGE };
    }
  }

  const sid = randomUUID();
  // klaim atomik: dua login bersamaan tidak bisa sama-sama berhasil
  const claim = await prisma.student.updateMany({
    where: { id: studentId, sessionId: current.sessionId },
    data: { sessionId: sid, sessionSeenAt: now },
  });
  if (claim.count === 0) {
    return { ok: false, message: MULTI_LOGIN_MESSAGE };
  }

  return { ok: true, token: await signStudentSession(studentId, now.getTime(), sid) };
}

/** Catat aktivitas sesi (dibatasi SESSION_TOUCH_MS). */
export async function touchStudentSession(
  studentId: string,
  sessionSeenAt: Date | null,
) {
  const now = Date.now();
  if (sessionSeenAt && now - sessionSeenAt.getTime() < SESSION_TOUCH_MS) return;
  await prisma.student
    .update({ where: { id: studentId }, data: { sessionSeenAt: new Date(now) } })
    .catch(() => undefined);
}

/** Cookie sah hanya bila sesiId-nya masih sesi terbaru milik siswa. */
export const isCurrentSession = (
  stored: string | null,
  fromToken: string | null,
): boolean => stored === null || stored === fromToken;
