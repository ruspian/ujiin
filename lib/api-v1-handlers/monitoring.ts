import { onlyParticipants } from "@/lib/exam-participants";
import { OFFLINE_AFTER_MS } from "@/lib/monitoring-rows";
import { monitoringWindow } from "@/lib/monitoring-window";
import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";
import { buildEvents } from "@/lib/api-v1-beranda";
import { prisma } from "@/lib/prisma";
import { fail, json } from "@/lib/api-v1";
import { type Ctx } from "./context";

export async function monitoringList({ user }: Ctx) {
  const now = new Date();
  const exams = await prisma.exam.findMany({
    where: {
      status: { not: "COMPLETED" },
      academicYear: { active: true },
      // hanya jadwal yang sedang berlangsung (termasuk yang diperpanjang)
      ...monitoringWindow(now),
      ...(user.role === "ADMIN" ? {} : { supervisorId: user.id }),
    },
    include: {
      subject: { select: { name: true } },
      examType: { select: { name: true } },
      classes: { select: { name: true } },
      supervisor: { select: { name: true } },
      _count: { select: { attempts: true } },
    },
    orderBy: { startTime: "asc" },
    take: 200,
  });
  return json(
    exams.map((e) => ({
      id: e.id,
      title: e.title,
      subject: e.subject.name,
      examType: e.examType.name,
      classes: e.classes.map((c) => c.name),
      supervisor: e.supervisor?.name ?? null,
      startTime: e.startTime,
      endTime: e.endTime,
      duration: e.duration,
      status: e.status,
      token: e.token,
      attempts: e._count.attempts,
    })),
  );
}

/** Sama dengan penanda di halaman web: log 'login ganda' pada percobaan siswa. */
export const hasMultiLoginLog = (logs: unknown) =>
  Array.isArray(logs) &&
  logs.some(
    (l) =>
      typeof (l as { jenis?: unknown })?.jenis === "string" &&
      ((l as { jenis: string }).jenis).includes("login ganda"),
  );

export async function monitoringDetail({ user, segs }: Ctx) {
  const id = segs[1];
  await finalizeExpiredAttempts({ examIds: [id] });
  const exam = await prisma.exam.findFirst({
    where: {
      id,
      ...(user.role === "ADMIN"
        ? {}
        : { OR: [{ supervisorId: user.id }, { authorId: user.id }] }),
    },
    include: {
      subject: { select: { name: true } },
      attempts: true,
      participants: { select: { id: true } },
      classes: {
        include: {
          students: {
            where: {
              OR: [{ status: "ACTIVE" }, { attempts: { some: { examId: id } } }],
            },
            orderBy: { name: "asc" },
          },
        },
      },
    },
  });
  if (!exam) return fail("Ujian tidak ditemukan / bukan akses Anda.", 404);

  const now = Date.now();
  const rows = exam.classes
    .flatMap((c) =>
      onlyParticipants(c.students, exam.participants).map((s) => ({ s, className: c.name })),
    )
    .sort((a, b) => a.s.name.localeCompare(b.s.name))
    .map(({ s, className }) => {
      const a = exam.attempts.find((x) => x.studentId === s.id) ?? null;
      const ongoing = a?.status === "ONGOING";
      const last = a?.lastSeenAt?.getTime() ?? null;
      return {
        studentId: s.id,
        nisn: s.nisn,
        name: s.name,
        className,
        status: a?.status ?? "NOT_STARTED",
        violationCount: a?.violationCount ?? 0,
        score: a?.score ?? null,
        extraSeconds: a?.extraSeconds ?? 0,
        offline: ongoing && (last === null || now - last > OFFLINE_AFTER_MS),
        silentSeconds:
          ongoing && last !== null
            ? Math.max(0, Math.floor((now - last) / 1000))
            : null,
        startedAt: a?.startTime ?? null,
        finishedAt: a && a.status !== "ONGOING" ? (a.endTime ?? null) : null,
        multiLogin: hasMultiLoginLog(a?.violationLogs),
      };
    });
  const events = buildEvents(
    exam.classes
      .flatMap((c) => c.students)
      .flatMap((s) => {
        const a = exam.attempts.find((x) => x.studentId === s.id);
        return a
          ? [{ studentId: s.id, name: s.name, startTime: a.startTime, endTime: a.endTime, status: a.status, violationLogs: a.violationLogs }]
          : [];
      }),
  );

  return json({
    id: exam.id,
    title: exam.title,
    subject: exam.subject.name,
    status: exam.status,
    token: exam.token,
    startTime: exam.startTime,
    endTime: exam.endTime,
    duration: exam.duration,
    announcement: exam.announcement,
    now: new Date(now).toISOString(),
    rows,
    events,
  });
}
