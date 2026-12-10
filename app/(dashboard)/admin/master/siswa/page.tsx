import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import Siswa from "@/components/layout/siswa/Siswa";

export default async function DataSiswaPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;

  const search = params.search || "";
  const limit = 10;
  const page = Math.max(1, Number(params?.page) || 1);

  // Tab "aktif" (default) hanya siswa ACTIVE; "alumni" = lulus/keluar/mutasi.
  const view = params.status === "alumni" ? "alumni" : "aktif";
  const statusWhere: Prisma.StudentWhereInput =
    view === "alumni" ? { status: { not: "ACTIVE" } } : { status: "ACTIVE" };

  const whereCondition: Prisma.StudentWhereInput = search
    ? {
        ...statusWhere,
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { nisn: { contains: search, mode: "insensitive" } },
        ],
      }
    : statusWhere;

  const [students, totalCount, classes, religions, activeCount, alumniCount] = await Promise.all([
    prisma.student.findMany({
      where: whereCondition,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        class: true,
        religion: true,
      },
    }),
    prisma.student.count({ where: whereCondition }),
    prisma.class.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      select: { id: true, name: true, level: true },
    }),
    prisma.religion.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.student.count({ where: { status: "ACTIVE" } }),
    prisma.student.count({ where: { status: { not: "ACTIVE" } } }),
  ]);

  const totalPages = Math.ceil(totalCount / limit);

  const formattedStudents = students.map((s) => ({
    id: s.id,
    nisn: s.nisn,
    name: s.name,
    className: s.class.name,
    classId: s.class.id,
    religionId: s.religionId,
    religionName: s.religion?.name,
    status: s.status,
  }));

  return (
    <Siswa
      students={formattedStudents}
      classes={classes}
      religions={religions}
      totalCount={totalCount}
      totalPages={totalPages}
      currentPage={page}
      view={view}
      activeCount={activeCount}
      alumniCount={alumniCount}
    />
  );
}
