import type { Prisma } from "@prisma/client";

type StudentRef = { id: string; classId: string; religionId: string | null };

/** Jadwal yang sedang terbuka dan boleh diikuti siswa (kelas, agama, daftar peserta susulan). */
export const openExamsWhere = (student: StudentRef, now: Date): Prisma.ExamWhereInput => ({
  status: "PUBLISHED",
  classes: { some: { id: student.classId } },
  startTime: { lte: now },
  AND: [
    {
      // jadwal belum berakhir, ATAU siswa ini masih punya tambahan waktu dari pengawas
      OR: [
        { endTime: { gte: now } },
        { attempts: { some: { studentId: student.id, status: "ONGOING", extraSeconds: { gt: 0 } } } },
      ],
    },
    {
      OR: [{ subject: { religionId: null } }, { subject: { religionId: student.religionId } }],
    },
    {
      OR: [{ participants: { none: {} } }, { participants: { some: { id: student.id } } }],
    },
  ],
});

type ExamLite = { id: string; parentExamId: string | null; startTime: Date };
type AttemptLite = { examId: string; status: string };

const isMakeup = (e: ExamLite) => e.parentExamId !== null;
const byStart = (a: ExamLite, b: ExamLite) => a.startTime.getTime() - b.startTime.getTime();

/**
 * Jadwal yang ditampilkan ke siswa saat beberapa jadwal terbuka bersamaan:
 * 1) yang sedang dikerjakan (supaya bisa lanjut), 2) jadwal utama yang belum selesai,
 * 3) jadwal susulan yang belum selesai. Null bila semua sudah selesai.
 */
export const pickExamForStudent = <T extends ExamLite>(
  open: T[],
  attempts: AttemptLite[],
): T | null => {
  const ongoing = new Set(
    attempts.filter((a) => a.status === "ONGOING").map((a) => a.examId),
  );
  const done = new Set(attempts.filter((a) => a.status === "SUBMITTED").map((a) => a.examId));
  const cheated = new Set(attempts.filter((a) => a.status === "CHEATED").map((a) => a.examId));
  const notDone = open.filter((e) => !done.has(e.id));
  // Ujian yang terblokir (CHEATED) tidak boleh menutupi ujian lain yang masih bisa dikerjakan;
  // kalau hanya itu yang ada, tetap ditampilkan agar siswa tahu statusnya.
  const workable = notDone.filter((e) => !cheated.has(e.id));
  const pending = workable.length > 0 ? workable : notDone;

  const resuming = pending.filter((e) => ongoing.has(e.id)).sort(byStart);
  if (resuming.length > 0) return resuming[0];
  const regular = pending.filter((e) => !isMakeup(e)).sort(byStart);
  if (regular.length > 0) return regular[0];
  return pending.sort(byStart)[0] ?? null;
};

/**
 * Pesan penolakan bila siswa mencoba memulai `target` padahal ada ujian lain yang
 * harus didahulukan; null bila boleh. Jadwal utama selalu didahulukan dari susulan,
 * dan ujian yang sedang berjalan tidak boleh ditinggal.
 */
export const startBlockedReason = <T extends ExamLite>(
  target: T,
  open: T[],
  attempts: AttemptLite[],
): string | null => {
  const ongoing = new Set(
    attempts.filter((a) => a.status === "ONGOING").map((a) => a.examId),
  );
  if (ongoing.has(target.id)) return null; // melanjutkan
  if (open.some((e) => e.id !== target.id && ongoing.has(e.id))) {
    return "Selesaikan ujian yang sedang berjalan dulu.";
  }
  const picked = pickExamForStudent(open, attempts);
  if (picked && picked.id !== target.id && isMakeup(target)) {
    return "Selesaikan ujian lain yang jadwalnya lebih dulu, baru ujian susulan.";
  }
  return null;
};
