import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import {
  PengumumanForm,
  TambahWaktu,
} from "@/components/layout/monitoring/MonitoringTools";
import MonitoringHeader from "@/components/layout/monitoring/detail/MonitoringHeader";
import MonitoringLive from "@/components/layout/monitoring/detail/MonitoringLive";
import { loadMonitoringSnapshot } from "@/lib/monitoring-snapshot";

export default async function DetailMonitoringPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "GURU") redirect("/login");

  const { id } = await params;
  const snapshot = await loadMonitoringSnapshot(id, session.user.id);

  if (!snapshot) {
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

  const { meta, live } = snapshot;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <MonitoringHeader
        examId={meta.examId}
        title={meta.title}
        subjectName={meta.subjectName}
        classNames={meta.classNames}
      />

      <MonitoringLive examId={id} initial={live}>
        <div className="grid gap-4 lg:grid-cols-2">
          <PengumumanForm examId={id} />
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 text-xs font-bold text-gray-600">
              Tambah Waktu (semua yang sedang mengerjakan)
            </h3>
            <TambahWaktu examId={id} label="Tambah untuk Semua" />
            <p className="mt-2 text-xs font-medium text-gray-400">
              Untuk satu siswa saja, pakai tombol di kolom Opsi pada tabel.
              Tambahkan sebelum waktu siswa habis.
            </p>
          </div>
        </div>
      </MonitoringLive>
    </div>
  );
}
