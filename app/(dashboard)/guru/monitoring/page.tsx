import { monitoringWindow } from "@/lib/monitoring-window";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import MonitoringList from "@/components/layout/monitoring/MonitoringList";

export default async function DaftarMonitoringPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "GURU") redirect("/login");

  // Hanya jadwal yang sedang berlangsung; yang sudah lewat / belum mulai
  // disembunyikan supaya pengawas tidak bingung.
  const now = new Date();

  const supervisedExams = await prisma.exam.findMany({
    where: {
      supervisorId: session.user.id,
      status: { not: "COMPLETED" },
      academicYear: { active: true },
      ...monitoringWindow(now),
    },
    include: {
      subject: true,
      classes: true,
      examType: true,
      supervisor: { select: { name: true } },
      academicYear: { select: { year: true, semester: true } },
      _count: {
        select: { attempts: true },
      },
    },
    orderBy: { startTime: "asc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Jadwal Pengawasan</h1>
      </div>

      <MonitoringList exams={supervisedExams} />
    </div>
  );
}
