import { prisma } from "@/lib/prisma";
import { json } from "@/lib/api-v1";
import { examScope, type Ctx } from "./context";

export async function me({ user }: Ctx) {
  return json(user);
}

export async function dashboard({ user }: Ctx) {
  const [siswa, kelas, mapel, ujianAktif, soal, diawasi, guru] =
    await Promise.all([
      prisma.student.count({ where: { status: "ACTIVE" } }),
      prisma.class.count(),
      prisma.subject.count(),
      prisma.exam.count({ where: { status: "PUBLISHED", ...examScope(user) } }),
      prisma.question.count({
        where: user.role === "ADMIN" ? {} : { authorId: user.id },
      }),
      prisma.exam.count({
        where: {
          supervisorId: user.id,
          status: { not: "COMPLETED" },
          academicYear: { active: true },
        },
      }),
      prisma.user.count({ where: { role: "GURU" } }),
    ]);
  return json({
    role: user.role,
    siswaAktif: siswa,
    kelas,
    mapel,
    ujianAktif,
    soalSaya: soal,
    ujianDiawasi: diawasi,
    guru: user.role === "ADMIN" ? guru : null,
  });
}
