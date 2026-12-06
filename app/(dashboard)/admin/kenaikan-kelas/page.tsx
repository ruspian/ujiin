import KenaikanKelasClient from "@/components/layout/KenaikanKelasClient";
import ArsipCard from "@/components/layout/ArsipCard";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function KenaikanKelasPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") redirect("/login");

  // Ambil semua kelas untuk drop-down
  const classes = await prisma.class.findMany({
    orderBy: [{ level: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      level: true,
    },
  });

  const allStudents = await prisma.student.findMany({
    where: {
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      nisn: true,
      classId: true,
    },
    orderBy: { name: "asc" },
  });

  const years = await prisma.academicYear.findMany({
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
    select: { id: true, year: true, semester: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Kelola Kenaikan Kelas & Kelulusan
        </h1>
      </div>

      <ArsipCard
        years={years.map((y) => ({
          id: y.id,
          label: `${y.year} - ${y.semester}`,
        }))}
      />

      <KenaikanKelasClient classes={classes} allStudents={allStudents} />
    </div>
  );
}
