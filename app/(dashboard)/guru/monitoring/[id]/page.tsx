import { prisma } from "@/lib/prisma";
import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import AutoRefresh from "@/components/layout/shared/AutoRefresh";
import { onlyParticipants } from "@/lib/exam-participants";
import { PengumumanForm, TambahWaktu } from "@/components/layout/monitoring/MonitoringTools";
import MonitoringHeader from "@/components/layout/monitoring/detail/MonitoringHeader";
import MonitoringStats from "@/components/layout/monitoring/detail/MonitoringStats";
import StudentStatusTable from "@/components/layout/monitoring/detail/StudentStatusTable";
import {
  buildMonitoringRows,
  buildMonitoringStats,
  isMonitoringFinished,
  sortByAttention,
  toRowView,
} from "@/lib/monitoring-rows";

const currentTimeMs = () => Date.now();

export default async function DetailMonitoringPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "GURU") redirect("/login");

  const { id } = await params;

  await finalizeExpiredAttempts({ examIds: [id] });

  const exam = await prisma.exam.findUnique({
    where: {
      id: id,
      supervisorId: session.user.id,
    },
    select: {
      id: true,
      title: true,
      endTime: true,
      subject: { select: { name: true } },
      // hanya kolom yang ditampilkan: jawaban dan nilai esai tidak ikut ditarik tiap 5 detik
      attempts: {
        select: {
          studentId: true,
          status: true,
          startTime: true,
          lastSeenAt: true,
          violationCount: true,
          violationLogs: true,
        },
      },
      participants: { select: { id: true } },
      classes: {
        select: {
          name: true,
          students: {
            where: {
              OR: [{ status: "ACTIVE" }, { attempts: { some: { examId: id } } }],
            },
            select: { id: true, name: true, nisn: true },
            orderBy: { name: "asc" },
          },
        },
      },
    },
  });

  if (!exam) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-10 text-center bg-white rounded-2xl border border-gray-200">
        <ShieldAlert size={64} className="text-red-500 mb-6" />
        <h2 className="text-2xl font-bold text-gray-900">Akses Ditolak</h2>
        <Link href="/guru/monitoring" className="mt-6 text-blue-600 font-bold">
          Kembali ke Jadwal
        </Link>
      </div>
    );
  }

  const allStudents = onlyParticipants(
    exam.classes.flatMap((c) => c.students),
    exam.participants,
  ).sort((a, b) => a.name.localeCompare(b.name));

  const nowMs = currentTimeMs(); // server component: dihitung per permintaan
  const rows = buildMonitoringRows(allStudents, exam.attempts, nowMs);
  const stats = buildMonitoringStats(allStudents.length, exam.attempts, rows);
  const examFinished = isMonitoringFinished(rows, exam.endTime.getTime(), nowMs);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <AutoRefresh interval={10000} active={!examFinished} />

      <MonitoringHeader
        examId={exam.id}
        title={exam.title}
        subjectName={exam.subject.name}
        classNames={exam.classes.map((c) => c.name)}
      />

      <MonitoringStats stats={stats} />

      <div className="grid gap-4 lg:grid-cols-2">
        <PengumumanForm examId={id} />
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-xs font-bold text-gray-600">
            Tambah Waktu (semua yang sedang mengerjakan)
          </h3>
          <TambahWaktu examId={id} label="Tambah untuk Semua" />
          <p className="mt-2 text-xs font-medium text-gray-400">
            Untuk satu siswa saja, pakai tombol di kolom Opsi pada tabel. Tambahkan
            sebelum waktu siswa habis.
          </p>
        </div>
      </div>

      <StudentStatusTable examId={id} rows={sortByAttention(rows).map(toRowView)} />
    </div>
  );
}
