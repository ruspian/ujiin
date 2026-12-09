import { monitoringWindow } from "@/lib/monitoring-window";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import FinishedExamList from "@/components/layout/monitoring/FinishedExamList";
import MonitoringList from "@/components/layout/monitoring/MonitoringList";

const FINISHED_LOOKBACK_DAYS = 30;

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

  // Jadwal yang sudah lewat tetap perlu diakses untuk melengkapi/mengunduh berita acara.
  const finishedExams = await prisma.exam.findMany({
    where: {
      supervisorId: session.user.id,
      status: { in: ["PUBLISHED", "COMPLETED"] },
      endTime: {
        lt: now,
        gte: new Date(now.getTime() - FINISHED_LOOKBACK_DAYS * 24 * 60 * 60 * 1000),
      },
      id: { notIn: supervisedExams.map((e) => e.id) },
    },
    select: {
      id: true,
      title: true,
      endTime: true,
      subject: { select: { name: true } },
      classes: { select: { name: true } },
    },
    orderBy: { endTime: "desc" },
    take: 30,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Jadwal Pengawasan</h1>
      </div>

      <MonitoringList exams={supervisedExams} />
      <FinishedExamList exams={finishedExams} />
    </div>
  );
}
