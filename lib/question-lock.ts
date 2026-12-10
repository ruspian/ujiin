import { prisma } from "@/lib/prisma";

export type LockingExam = { id: string; title: string };

/**
 * Jadwal yang "mengunci" soal: sudah ada siswa yang mengerjakan, atau sedang
 * berjalan sekarang. Mengubah kunci/skor/hapus soal saat itu membuat nilai
 * satu kelas tidak sebanding.
 */
export const findLockingExam = async (
  questionIds: string[],
  now = new Date(),
): Promise<LockingExam | null> =>
  prisma.exam.findFirst({
    where: {
      questions: { some: { id: { in: questionIds } } },
      OR: [
        { attempts: { some: {} } },
        { status: "PUBLISHED", startTime: { lte: now }, endTime: { gte: now } },
      ],
    },
    select: { id: true, title: true },
  });

export const lockedMessage = (exam: LockingExam, action: "hapus" | "ubah") =>
  `Soal ini dipakai di jadwal "${exam.title}" yang sedang berjalan atau sudah dikerjakan siswa, jadi tidak bisa di${action}. Minta admin menghapus hasil ujian dulu bila memang perlu.`;

type Scoring = { type: string; score: number; correctAnswer: string; optionCount: number };

/** Perubahan yang memengaruhi penilaian (teks soal/opsi boleh diperbaiki). */
export const changesScoring = (before: Scoring, after: Scoring): boolean =>
  before.type !== after.type ||
  before.score !== after.score ||
  before.correctAnswer !== after.correctAnswer ||
  before.optionCount !== after.optionCount;
