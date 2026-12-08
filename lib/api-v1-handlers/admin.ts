import { prisma } from "@/lib/prisma";
import { fail, json } from "@/lib/api-v1";
import * as forms from "@/lib/api-v1-forms";
import { type Ctx } from "./context";

export async function adminList({ segs }: Ctx) {
  switch (segs[1]) {
    case "siswa": {
      const items = await prisma.student.findMany({
        orderBy: [{ status: "asc" }, { name: "asc" }],
        select: {
          id: true,
          nisn: true,
          name: true,
          status: true,
          session: true,
          room: true,
          classId: true,
          religionId: true,
          class: { select: { id: true, name: true } },
          religion: { select: { name: true } },
        },
        take: 5000,
      });
      return json(items);
    }
    case "kelas":
      return json(
        (
          await prisma.class.findMany({
            orderBy: [{ level: "asc" }, { name: "asc" }],
            include: { _count: { select: { students: true } } },
          })
        ).map((c) => ({
          id: c.id,
          name: c.name,
          level: c.level,
          students: c._count.students,
        })),
      );
    case "mapel":
      return json(
        (
          await prisma.subject.findMany({
            orderBy: { name: "asc" },
            include: {
              religion: { select: { name: true } },
              assignments: {
                select: {
                  classId: true,
                  teacherId: true,
                  class: { select: { name: true } },
                  teacher: { select: { name: true } },
                },
              },
            },
          })
        ).map((s) => ({
          id: s.id,
          name: s.name,
          religion: s.religion?.name ?? null,
          religionId: s.religionId,
          plot: s.assignments.map((a) => ({ classId: a.classId, teacherId: a.teacherId })),
          assignments: s.assignments.map((a) => ({
            class: a.class.name,
            teacher: a.teacher.name,
          })),
        })),
      );
    case "jenis-ujian":
      return json(await prisma.examType.findMany({ orderBy: { name: "asc" } }));
    case "agama":
      return json(await prisma.religion.findMany({ orderBy: { name: "asc" } }));
    case "tahun-ajaran":
      return json(
        await prisma.academicYear.findMany({
          orderBy: [{ active: "desc" }, { year: "desc" }],
        }),
      );
    case "pengguna":
      return json(
        await prisma.user.findMany({
          orderBy: [{ role: "asc" }, { name: "asc" }],
          select: { id: true, name: true, username: true, role: true },
        }),
      );
    case "jadwal":
      return json(
        (
          await prisma.exam.findMany({
            orderBy: { startTime: "desc" },
            take: 300,
            include: {
              subject: { select: { name: true } },
              examType: { select: { name: true } },
              classes: { select: { name: true } },
              supervisor: { select: { name: true } },
              academicYear: { select: { year: true, semester: true, active: true } },
            },
          })
        ).map((e) => ({
          id: e.id,
          title: e.title,
          subject: e.subject.name,
          examType: e.examType.name,
          classes: e.classes.map((c) => c.name),
          supervisor: e.supervisor?.name ?? null,
          year: `${e.academicYear.year} ${e.academicYear.semester}`,
          yearId: e.academicYearId,
          yearActive: e.academicYear.active,
          startTime: e.startTime,
          endTime: e.endTime,
          duration: e.duration,
          status: e.status,
          token: e.token,
        })),
      );
    case "sekolah":
      return json(await prisma.schoolProfile.findFirst());
    case "kenaikan":
      return forms.kenaikanData();
    case "jadwal-item":
      return segs[2] ? forms.jadwalItem(segs[2]) : fail("id wajib.", 400);
    default:
      return fail("Sumber data tidak dikenal.", 404);
  }
}
