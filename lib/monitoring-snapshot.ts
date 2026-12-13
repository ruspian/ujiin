import { prisma } from "@/lib/prisma";
import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";
import { onlyParticipants } from "@/lib/exam-participants";
import {
  buildMonitoringRows,
  buildMonitoringStats,
  compareNames,
  isMonitoringFinished,
  sortByAttention,
  toRowView,
  type MonitoringRowView,
  type MonitoringStats,
} from "@/lib/monitoring-rows";

/** Bagian yang berubah selama ujian: dikirim ulang tiap polling. */
export type MonitoringLiveData = {
  stats: MonitoringStats;
  rows: MonitoringRowView[];
  /** true: tak ada lagi yang perlu dipantau, polling boleh berhenti. */
  finished: boolean;
  /** Waktu server (ms) saat data dibuat; dipakai memilih data yang lebih baru. */
  generatedAt: number;
};

/** Bagian tetap halaman (judul, mapel, kelas). */
export type MonitoringMeta = {
  examId: string;
  title: string;
  subjectName: string;
  classNames: string[];
};

/**
 * Data Monitoring satu jadwal. Dipakai halaman (render awal) dan endpoint polling,
 * jadi isi dan aturan aksesnya sama persis. Hanya pengawas jadwal itu yang mendapat
 * hasil; selain itu null (jadwal tidak ada atau bukan miliknya).
 */
export const loadMonitoringSnapshot = async (
  examId: string,
  supervisorId: string,
): Promise<{ meta: MonitoringMeta; live: MonitoringLiveData } | null> => {
  // pengerjaan yang waktunya habis dikumpulkan dulu supaya statusnya benar
  await finalizeExpiredAttempts({ examIds: [examId] });

  const exam = await prisma.exam.findUnique({
    where: { id: examId, supervisorId },
    select: {
      id: true,
      title: true,
      endTime: true,
      subject: { select: { name: true } },
      // hanya kolom yang ditampilkan: jawaban dan nilai esai tidak ikut ditarik
      attempts: {
        select: {
          studentId: true,
          status: true,
          startTime: true,
          lastSeenAt: true,
          violationCount: true,
          violationLogs: true,
        },
      },
      participants: { select: { id: true } },
      classes: {
        select: {
          name: true,
          students: {
            where: {
              OR: [{ status: "ACTIVE" }, { attempts: { some: { examId } } }],
            },
            select: { id: true, name: true, nisn: true },
            orderBy: { name: "asc" },
          },
        },
      },
    },
  });
  if (!exam) return null;

  const students = onlyParticipants(
    exam.classes.flatMap((c) => c.students),
    exam.participants,
  ).sort((a, b) => compareNames(a.name, b.name));

  const nowMs = Date.now();
  const rows = buildMonitoringRows(students, exam.attempts, nowMs);
  const stats = buildMonitoringStats(students.length, exam.attempts, rows);

  return {
    meta: {
      examId: exam.id,
      title: exam.title,
      subjectName: exam.subject.name,
      classNames: exam.classes.map((c) => c.name),
    },
    live: {
      stats,
      rows: sortByAttention(rows).map(toRowView),
      finished: isMonitoringFinished(rows, exam.endTime.getTime(), nowMs),
      generatedAt: nowMs,
    },
  };
};
