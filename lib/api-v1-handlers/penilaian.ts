import { canTeacherAccessAttempt } from "@/lib/teacher-access";
import { prisma } from "@/lib/prisma";
import { fail, json } from "@/lib/api-v1";
import { pickYear, type Ctx } from "./context";

export async function penilaianExams({ user, q }: Ctx) {
  const ay = await pickYear(q);
  const exams = await prisma.exam.findMany({
    where: {
      status: { in: ["PUBLISHED", "COMPLETED"] },
      ...(ay ? { academicYearId: ay.id } : {}),
      ...(user.role === "ADMIN"
        ? {}
        : {
            // Guru hanya menilai/merekap mapel yang ia ampu. Menjadi pengawas
            // atau pembuat jadwal saja tidak cukup (sama dengan web).
            subject: { assignments: { some: { teacherId: user.id } } },
          }),
    },
    select: {
      id: true,
      title: true,
      status: true,
      startTime: true,
      subject: { select: { name: true } },
      examType: { select: { name: true } },
      classes: { select: { name: true } },
      academicYear: { select: { year: true, semester: true } },
      _count: { select: { attempts: true } },
    },
    orderBy: { startTime: "desc" },
    take: 200,
  });
  return json(
    exams.map((e) => ({
      id: e.id,
      title: e.title,
      status: e.status,
      startTime: e.startTime,
      subject: e.subject.name,
      examType: e.examType.name,
      classes: e.classes.map((c) => c.name),
      attempts: e._count.attempts,
      year: `${e.academicYear.year} ${e.academicYear.semester}`,
    })),
  );
}

export async function penilaianDetail({ user, segs }: Ctx) {
  const id = segs[1];
  const exam = await prisma.exam.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      authorId: true,
      supervisorId: true,
      subjectId: true,
      subject: { select: { name: true } },
      classes: { select: { id: true, name: true } },
    },
  });
  if (!exam) return fail("Ujian tidak ditemukan.", 404);
  if (user.role === "GURU") {
    if (!(await canTeacherAccessAttempt(user.id, exam)))
      return fail("Akses ditolak: Anda bukan pengampu mapel ini.", 403);
  }
  const attempts = await prisma.attempt.findMany({
    where: { examId: id },
    select: {
      id: true,
      status: true,
      score: true,
      violationCount: true,
      startTime: true,
      endTime: true,
      student: {
        select: { nisn: true, name: true, class: { select: { name: true } } },
      },
    },
  });
  const rows = attempts
    .map((a) => ({
      attemptId: a.id,
      nisn: a.student.nisn,
      name: a.student.name,
      className: a.student.class?.name ?? "",
      status: a.status,
      score: a.score,
      violationCount: a.violationCount,
      startTime: a.startTime,
      endTime: a.endTime,
    }))
    .sort(
      (a, b) =>
        a.className.localeCompare(b.className) || a.name.localeCompare(b.name),
    );
  return json({
    id: exam.id,
    title: exam.title,
    subject: exam.subject.name,
    classes: exam.classes.map((c) => c.name),
    rows,
  });
}
