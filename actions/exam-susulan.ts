"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/require-role";
import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";
import { canTakeExam } from "@/lib/exam-participants";

export type MakeupCandidate = {
  id: string;
  name: string;
  nisn: string | null;
  className: string;
  /** Sudah punya attempt di jadwal ini (mis. terputus lalu otomatis terkirim). */
  hasAttempt: boolean;
  /** Masih berstatus mengerjakan: belum boleh direset. */
  ongoing: boolean;
  score: number | null;
};

export type MakeupConflict = { studentId: string; examTitle: string };

/**
 * Siswa aktif di kelas jadwal (dan, bila jadwal itu susulan, terdaftar sebagai peserta).
 * Yang sudah punya attempt ikut ditampilkan terpisah, supaya yang terputus bisa direset.
 */
export async function getMakeupCandidates(examId: string) {
  const user = await requireRole("ADMIN");
  if (!user)
    return { success: false as const, message: "Akses ditolak!", data: [] };

  // attempt yang sudah lewat batas waktu dikunci dulu, supaya statusnya akurat
  await finalizeExpiredAttempts({ examIds: [examId] });

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: {
      participants: { select: { id: true } },
      classes: {
        select: {
          name: true,
          students: {
            where: { status: "ACTIVE" },
            select: {
              id: true,
              name: true,
              nisn: true,
              attempts: {
                where: { examId },
                select: { status: true, score: true },
              },
            },
            orderBy: { name: "asc" },
          },
        },
      },
    },
  });
  if (!exam)
    return {
      success: false as const,
      message: "Jadwal tidak ditemukan!",
      data: [],
    };

  const allowed = exam.participants.length
    ? new Set(exam.participants.map((p) => p.id))
    : null;
  const data: MakeupCandidate[] = exam.classes
    .flatMap((c) =>
      c.students.map((s) => ({
        id: s.id,
        name: s.name,
        nisn: s.nisn,
        className: c.name,
        hasAttempt: s.attempts.length > 0,
        ongoing: s.attempts[0]?.status === "ONGOING",
        score: s.attempts[0]?.score ?? null,
      })),
    )
    .filter((s) => !allowed || allowed.has(s.id));
  return { success: true as const, data };
}

/** Jadwal lain yang jamnya beririsan dengan jendela susulan, per siswa (informasi, bukan blokir). */
export async function getMakeupConflicts(input: {
  studentIds: string[];
  startTime: string;
  endTime: string;
}) {
  const user = await requireRole("ADMIN");
  if (!user) return { success: false as const, data: [] as MakeupConflict[] };
  const start = new Date(input.startTime);
  const end = new Date(input.endTime);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return { success: true as const, data: [] as MakeupConflict[] };
  }

  const [students, exams] = await Promise.all([
    prisma.student.findMany({
      where: { id: { in: input.studentIds } },
      select: { id: true, classId: true },
    }),
    prisma.exam.findMany({
      where: {
        status: "PUBLISHED",
        startTime: { lt: end },
        endTime: { gt: start },
      },
      select: {
        title: true,
        classes: { select: { id: true } },
        participants: { select: { id: true } },
      },
    }),
  ]);

  const data: MakeupConflict[] = students.flatMap((s) => {
    const clash = exams.find((e) => canTakeExam(e, s));
    return clash ? [{ studentId: s.id, examTitle: clash.title }] : [];
  });
  return { success: true as const, data };
}

type MakeupInput = {
  parentExamId: string;
  studentIds: string[];
  /** Siswa yang jawaban lamanya dihapus (terputus), subset dari studentIds. */
  resetStudentIds?: string[];
  startTime: string;
  endTime: string;
};

export async function createMakeupExam(input: MakeupInput) {
  const user = await requireRole("ADMIN");
  if (!user) return { success: false, message: "Akses ditolak!" };

  const start = new Date(input.startTime);
  const end = new Date(input.endTime);
  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return {
      success: false,
      message: "Waktu selesai harus setelah waktu mulai!",
    };
  }
  const ids = [...new Set(input.studentIds)];
  if (ids.length === 0)
    return { success: false, message: "Pilih minimal satu siswa!" };

  try {
    const parent = await prisma.exam.findUnique({
      where: { id: input.parentExamId },
      include: {
        classes: { select: { id: true } },
        questions: { select: { id: true } },
        participants: { select: { id: true } },
      },
    });
    if (!parent)
      return { success: false, message: "Jadwal asli tidak ditemukan!" };

    // Susulan dari susulan tetap menempel ke jadwal induk yang sama.
    const rootId = parent.parentExamId ?? parent.id;

    await finalizeExpiredAttempts({ examIds: [parent.id] });
    const resetIds = new Set(
      (input.resetStudentIds ?? []).filter((id) => ids.includes(id)),
    );

    const students = await prisma.student.findMany({
      where: {
        id: { in: ids },
        classId: { in: parent.classes.map((c) => c.id) },
      },
      select: {
        id: true,
        classId: true,
        attempts: { where: { examId: parent.id }, select: { status: true } },
      },
    });
    if (students.length !== ids.length) {
      return {
        success: false,
        message: "Ada siswa yang bukan peserta jadwal ini.",
      };
    }
    const withAttempt = students.filter((s) => s.attempts.length > 0);
    if (withAttempt.some((s) => !resetIds.has(s.id))) {
      return {
        success: false,
        message:
          "Ada siswa yang sudah mengerjakan. Centang reset jawaban untuk mengulang.",
      };
    }
    if (withAttempt.some((s) => s.attempts[0]?.status === "ONGOING")) {
      return {
        success: false,
        message: "Ada siswa yang masih mengerjakan ujian asli.",
      };
    }
    if (parent.participants.length) {
      const allowed = new Set(parent.participants.map((p) => p.id));
      if (ids.some((id) => !allowed.has(id))) {
        return {
          success: false,
          message: "Ada siswa yang bukan peserta jadwal ini.",
        };
      }
    }
    if (parent.questions.length === 0) {
      return { success: false, message: "Jadwal asli tidak punya soal." };
    }

    const classIds = [...new Set(students.map((s) => s.classId))];
    const baseTitle = parent.title.replace(/^\[Susulan\]\s*/, "");

    // Reset jawaban lama dan pembuatan susulan satu transaksi: bila gagal, jawaban lama tetap.
    await prisma.$transaction([
      ...(resetIds.size > 0
        ? [
            prisma.attempt.deleteMany({
              where: { examId: parent.id, studentId: { in: [...resetIds] } },
            }),
          ]
        : []),
      prisma.exam.create({
        data: {
          title: `[Susulan] ${baseTitle}`,
          subjectId: parent.subjectId,
          examTypeId: parent.examTypeId,
          academicYearId: parent.academicYearId,
          startTime: start,
          endTime: end,
          duration: parent.duration,
          randomizeQuestions: parent.randomizeQuestions,
          shuffleOptions: parent.shuffleOptions,
          showResult: parent.showResult,
          status: "PUBLISHED",
          authorId: user.id,
          supervisorId: parent.supervisorId,
          parentExamId: rootId,
          classes: { connect: classIds.map((id) => ({ id })) },
          questions: { connect: parent.questions.map((q) => ({ id: q.id })) },
          participants: { connect: students.map((s) => ({ id: s.id })) },
        },
      }),
    ]);

    revalidatePath("/admin/jadwal");
    revalidatePath("/guru/rekap-nilai");
    revalidatePath("/guru/penilaian");
    return {
      success: true,
      message: `Jadwal susulan dibuat untuk ${students.length} siswa.`,
    };
  } catch (error) {
    console.error("CREATE_MAKEUP_EXAM_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}
