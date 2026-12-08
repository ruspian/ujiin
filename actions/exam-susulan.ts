"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/require-role";

export type MakeupCandidate = {
  id: string;
  name: string;
  nisn: string | null;
  className: string;
};

/** Siswa di kelas jadwal yang belum punya attempt (dan, bila jadwal itu susulan, terdaftar sebagai peserta). */
export async function getMakeupCandidates(examId: string) {
  const user = await requireRole("ADMIN");
  if (!user) return { success: false as const, message: "Akses ditolak!", data: [] };

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: {
      participants: { select: { id: true } },
      classes: {
        select: {
          name: true,
          students: {
            where: { status: "ACTIVE", attempts: { none: { examId } } },
            select: { id: true, name: true, nisn: true },
            orderBy: { name: "asc" },
          },
        },
      },
    },
  });
  if (!exam) return { success: false as const, message: "Jadwal tidak ditemukan!", data: [] };

  const allowed = exam.participants.length
    ? new Set(exam.participants.map((p) => p.id))
    : null;
  const data: MakeupCandidate[] = exam.classes
    .flatMap((c) => c.students.map((s) => ({ ...s, className: c.name })))
    .filter((s) => !allowed || allowed.has(s.id));
  return { success: true as const, data };
}

type MakeupInput = {
  parentExamId: string;
  studentIds: string[];
  startTime: string;
  endTime: string;
};

export async function createMakeupExam(input: MakeupInput) {
  const user = await requireRole("ADMIN");
  if (!user) return { success: false, message: "Akses ditolak!" };

  const start = new Date(input.startTime);
  const end = new Date(input.endTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return { success: false, message: "Waktu selesai harus setelah waktu mulai!" };
  }
  const ids = [...new Set(input.studentIds)];
  if (ids.length === 0) return { success: false, message: "Pilih minimal satu siswa!" };

  try {
    const parent = await prisma.exam.findUnique({
      where: { id: input.parentExamId },
      include: {
        classes: { select: { id: true } },
        questions: { select: { id: true } },
        participants: { select: { id: true } },
      },
    });
    if (!parent) return { success: false, message: "Jadwal asli tidak ditemukan!" };

    // Susulan dari susulan tetap menempel ke jadwal induk yang sama.
    const rootId = parent.parentExamId ?? parent.id;

    const students = await prisma.student.findMany({
      where: {
        id: { in: ids },
        classId: { in: parent.classes.map((c) => c.id) },
        attempts: { none: { examId: parent.id } },
      },
      select: { id: true, classId: true },
    });
    if (students.length !== ids.length) {
      return {
        success: false,
        message: "Ada siswa yang bukan peserta jadwal ini atau sudah mengerjakan.",
      };
    }
    if (parent.participants.length) {
      const allowed = new Set(parent.participants.map((p) => p.id));
      if (ids.some((id) => !allowed.has(id))) {
        return { success: false, message: "Ada siswa yang bukan peserta jadwal ini." };
      }
    }
    if (parent.questions.length === 0) {
      return { success: false, message: "Jadwal asli tidak punya soal." };
    }

    const classIds = [...new Set(students.map((s) => s.classId))];
    const baseTitle = parent.title.replace(/^\[Susulan\]\s*/, "");

    await prisma.exam.create({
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
    });

    revalidatePath("/admin/jadwal");
    return { success: true, message: `Jadwal susulan dibuat untuk ${students.length} siswa.` };
  } catch (error) {
    console.error("CREATE_MAKEUP_EXAM_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}
