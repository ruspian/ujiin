import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { fail, json, yearRange } from "@/lib/api-v1";
import { pickYear, type Ctx } from "./context";

const PAGE_SIZE = 50;

export async function soalSubjects({ user, q }: Ctx) {
  const ay = await pickYear(q);
  const range = ay ? yearRange(ay.year) : null;
  const subjects = await prisma.subject.findMany({
    where:
      user.role === "ADMIN"
        ? {}
        : { assignments: { some: { teacherId: user.id } } },
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          questions: range ? { where: { createdAt: range } } : true,
        },
      },
      assignments: {
        where: user.role === "ADMIN" ? {} : { teacherId: user.id },
        select: { class: { select: { id: true, name: true } } },
      },
    },
    orderBy: { name: "asc" },
  });
  return json(
    subjects.map((s) => ({
      id: s.id,
      name: s.name,
      questionCount: s._count.questions,
      classes: s.assignments.map((a) => a.class),
    })),
  );
}

export async function soalList({ user, segs, q }: Ctx) {
  const subjectId = segs[1];
  if (user.role === "GURU") {
    const ok = await prisma.subjectAssignment.findFirst({
      where: { subjectId, teacherId: user.id },
      select: { id: true },
    });
    if (!ok) return fail("Bukan mapel Anda.", 403);
  }
  const page = Math.max(1, Number(q.get("page")) || 1);
  const search = (q.get("q") ?? "").trim();
  const ay = await pickYear(q);
  const range = ay ? yearRange(ay.year) : null;
  const qType = q.get("type");
  const examTypeId = q.get("examTypeId");
  const classId = q.get("classId");
  const where: Prisma.QuestionWhereInput = {
    subjectId,
    archivedAt: null,
    ...(search ? { text: { contains: search, mode: "insensitive" } } : {}),
    ...(range ? { createdAt: range } : {}),
    ...(qType ? { type: qType as Prisma.QuestionWhereInput["type"] } : {}),
    ...(examTypeId ? { examTypeId } : {}),
    ...(classId ? { classes: { some: { classId } } } : {}),
  };
  // Total bobot paket: abaikan pencarian & filter jenis soal.
  const paketWhere: Prisma.QuestionWhereInput = {
    subjectId,
    archivedAt: null,
    ...(range ? { createdAt: range } : {}),
    ...(examTypeId ? { examTypeId } : {}),
    ...(classId ? { classes: { some: { classId } } } : {}),
  };
  const [total, paket, items] = await Promise.all([
    prisma.question.count({ where }),
    prisma.question.aggregate({
      where: paketWhere,
      _sum: { score: true },
      _count: { _all: true },
    }),
    prisma.question.findMany({
      where,
      select: {
        id: true,
        text: true,
        type: true,
        score: true,
        options: true,
        correctAnswer: true,
        examType: { select: { name: true } },
        author: { select: { name: true } },
        createdAt: true,
        classes: { select: { class: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return json({
    total,
    totalBobot: paket._sum.score ?? 0,
    paketSoal: paket._count._all,
    page,
    pageSize: PAGE_SIZE,
    year: ay?.year ?? null,
    items: items.map((i) => ({
      id: i.id,
      text: i.text,
      type: i.type,
      score: i.score,
      options: i.options,
      correctAnswer: i.correctAnswer,
      examType: i.examType?.name ?? null,
      author: i.author.name,
      createdAt: i.createdAt,
      classes: i.classes.map((c) => c.class.name),
    })),
  });
}
