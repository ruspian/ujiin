import { prisma } from "@/lib/prisma";
import SubmitButton from "@/components/ui/SubmitButton";
import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  ShieldAlert,
  Clock,
  WifiOff,
} from "lucide-react";
import AutoRefresh from "@/components/layout/shared/AutoRefresh";
import { bebaskanLoginSiswa, resetSesiSiswa } from "@/actions/monitoring";
import { PengumumanForm, TambahWaktu } from "@/components/layout/monitoring/MonitoringTools";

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
    include: {
      subject: true,
      attempts: true,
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

  const allStudents = exam.classes
    .flatMap((c) => c.students)
    .sort((a, b) => a.name.localeCompare(b.name));

  // Heartbeat siswa tiap 15 detik: lewat 45 detik tanpa kabar = terputus
  const nowMs = currentTimeMs(); // server component: dihitung per permintaan
  const OFFLINE_AFTER_MS = 45_000;

  const rows = allStudents.map((student) => {
    const attempt = exam.attempts.find((a) => a.studentId === student.id) ?? null;
    const lastSeenMs = attempt?.lastSeenAt?.getTime() ?? null;
    const isOngoing = attempt?.status === "ONGOING";
    const silentSec =
      isOngoing && lastSeenMs !== null
        ? Math.max(0, Math.floor((nowMs - lastSeenMs) / 1000))
        : null;
    const isOffline =
      isOngoing &&
      (lastSeenMs === null || nowMs - lastSeenMs > OFFLINE_AFTER_MS);
    return { student, attempt, isOngoing, isOffline, silentSec };
  });

  // Siswa yang perlu perhatian pengawas tampil paling atas
  const priority = (r: (typeof rows)[number]) => {
    if (r.attempt?.status === "CHEATED") return 1;
    if (r.isOngoing && r.isOffline) return 0;
    if (r.isOngoing && (r.attempt?.violationCount ?? 0) > 0) return 2;
    if (r.isOngoing) return 3;
    if (!r.attempt) return 4;
    return 5;
  };
  const studentStatuses = [...rows].sort(
    (a, b) =>
      priority(a) - priority(b) ||
      (b.attempt?.violationCount ?? 0) - (a.attempt?.violationCount ?? 0) ||
      a.student.name.localeCompare(b.student.name),
  );
  const terputus = rows.filter((r) => r.isOffline).length;

  //  Statistik
  const totalPeserta = allStudents.length;
  const sudahSubmit = exam.attempts.filter(
    (a) => a.status === "SUBMITTED",
  ).length;
  const sedangMengerjakan = exam.attempts.filter(
    (a) => a.status === "ONGOING",
  ).length;
  const belumMulai =
    totalPeserta -
    (sudahSubmit +
      sedangMengerjakan +
      exam.attempts.filter((a) => a.status === "CHEATED").length);
  const bermasalah = exam.attempts.filter((a) => a.violationCount > 0).length;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <AutoRefresh interval={5000} />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div>
          <Link
            href="/guru/monitoring"
            className="text-xs font-bold text-gray-400 hover:text-teal-600 flex items-center gap-1 mb-3 w-fit px-2 py-1 bg-gray-50 rounded-md transition-colors"
          >
            <ChevronLeft size={14} /> KEMBALI
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 leading-tight">
            {exam.title}
          </h1>
          <div className="flex items-center gap-2 mt-2 text-sm font-bold text-gray-500">
            <span className="text-teal-600">{exam.subject.name}</span>
            <span>•</span>
            <span>{exam.classes.map((c) => c.name).join(", ")}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/guru/monitoring/${exam.id}/berita-acara`}
            className="px-5 py-2.5 bg-white text-teal-700 rounded-xl border-2 border-teal-600 text-sm font-bold hover:bg-teal-50 transition-colors"
          >
            Berita Acara & Absen
          </Link>
          <div className="px-5 py-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 flex items-center gap-2 shadow-sm">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping absolute" />
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full relative" />
            <span className="text-sm font-bold ml-1">
              Live Sync
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-400 truncate">
              Belum Mulai
            </p>
            <p className="text-2xl font-bold text-gray-800">{belumMulai}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-400 truncate">
              Mengerjakan
            </p>
            <p className="text-2xl font-bold text-gray-800">
              {sedangMengerjakan}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-400 truncate">
              Selesai
            </p>
            <p className="text-2xl font-bold text-gray-800">{sudahSubmit}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 min-w-0">
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-400 truncate">
              Pelanggaran
            </p>
            <p className="text-2xl font-bold text-gray-800">{bermasalah}</p>
          </div>
        </div>
        <div
          className={`p-3.5 sm:p-5 rounded-2xl border min-w-0 ${terputus > 0 ? "bg-amber-50 border-amber-300" : "bg-white border-gray-200"}`}
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-400 truncate">
              Terputus
            </p>
            <p className="text-2xl font-bold text-gray-800">{terputus}</p>
          </div>
        </div>
      </div>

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

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
          <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
            Absensi & Status Kelas
          </h3>
          <span className="text-xs font-bold text-gray-400 flex items-center gap-1 bg-white px-3 py-1.5 rounded-lg border border-gray-200 shadow-sm">
            <Clock size={12} /> Auto-Sync Aktif
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="text-xs font-bold text-gray-400 border-b border-gray-100">
                <th className="px-6 py-4">No</th>
                <th className="px-6 py-4">Nama Siswa</th>
                <th className="px-6 py-4">Waktu Mulai</th>
                <th className="px-6 py-4">Koneksi</th>
                <th className="px-6 py-4">Pelanggaran</th>
                <th className="px-6 py-4 text-center">Status Ujian</th>
                <th className="px-6 py-4 text-right">Opsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {studentStatuses.map((row, index) => {
                const logs = Array.isArray(row.attempt?.violationLogs)
                  ? (row.attempt?.violationLogs as unknown as {
                      jenis?: string;
                      action?: string;
                    }[])
                  : [];
                const hasMultiLogin = logs.some((l) =>
                  (l.jenis ?? "").includes("login ganda"),
                );
                const lastEntry = logs[logs.length - 1];
                const lastLog = lastEntry?.jenis ?? lastEntry?.action ?? "";
                return (
                <tr
                  key={row.student.id}
                  className={`transition-colors ${row.isOffline ? "bg-amber-50/70" : row.attempt?.status === "CHEATED" ? "bg-red-50/60" : "hover:bg-gray-50/50"}`}
                >
                  <td className="px-6 py-4 text-xs font-bold text-gray-400">
                    {index + 1}
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-bold text-gray-900 text-sm">
                      {row.student.name}
                    </p>
                    <p className="text-xs text-gray-400 font-medium mt-0.5">
                      {row.student.nisn}
                    </p>
                    {hasMultiLogin && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-[11px] font-bold text-purple-700">
                        Login ganda terdeteksi
                      </span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-xs text-gray-600 font-bold">
                    {row.attempt
                      ? row.attempt.startTime.toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })
                      : "-"}
                  </td>

                  <td className="px-6 py-4">
                    {row.isOngoing ? (
                      row.isOffline ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                          <WifiOff size={14} />
                          Terputus
                          {row.silentSec !== null &&
                            ` ${row.silentSec >= 60 ? `${Math.floor(row.silentSec / 60)} mnt` : `${row.silentSec} dtk`}`}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Online
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-gray-300 font-bold">-</span>
                    )}
                  </td>

                  <td className="px-6 py-4">
                    {row.attempt ? (
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-2 h-2 rounded-full ${row.attempt.violationCount >= 3 ? "bg-red-500 animate-pulse" : row.attempt.violationCount > 0 ? "bg-orange-400" : "bg-gray-200"}`}
                        />
                        <span
                          className={`text-xs font-bold ${row.attempt.violationCount >= 3 ? "text-red-600" : row.attempt.violationCount > 0 ? "text-orange-600" : "text-gray-400"}`}
                        >
                          {row.attempt.violationCount} Kali
                        </span>
                        {lastLog && (
                          <span
                            className="text-xs text-gray-400 font-medium max-w-56 wrap-break-word leading-snug"
                            title={lastLog}
                          >
                            {lastLog}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-300 font-bold">-</span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-center">
                    {!row.attempt ? (
                      <span className="px-3 py-1.5 rounded-lg text-xs font-bold border shadow-sm bg-gray-50 border-gray-200 text-gray-500">
                        BELUM MULAI
                      </span>
                    ) : (
                      <span
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border shadow-sm ${
                          row.attempt.status === "SUBMITTED"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : row.attempt.status === "CHEATED"
                              ? "bg-red-50 border-red-200 text-red-700"
                              : "bg-blue-50 border-blue-200 text-blue-700"
                        }`}
                      >
                        {row.attempt.status === "ONGOING"
                          ? "Aktif"
                          : row.attempt.status}
                      </span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-right">
                    {row.isOngoing && (
                      <div className="mb-2 flex justify-end">
                        <TambahWaktu
                          examId={id}
                          studentId={row.student.id}
                          label="+ Waktu"
                          compact
                        />
                      </div>
                    )}
                    {hasMultiLogin && (
                      <form action={bebaskanLoginSiswa} className="mb-2">
                        <input type="hidden" name="examId" value={id} />
                        <input
                          type="hidden"
                          name="studentId"
                          value={row.student.id}
                        />
                        <button
                          type="submit"
                          title="Lepas sesi login lama supaya siswa bisa login di perangkat lain"
                          className="text-xs font-bold text-purple-700 hover:bg-purple-50 px-3 py-2 rounded-xl border border-purple-100 transition-all active:scale-95 tracking-tighter"
                        >
                          Bebaskan Login
                        </button>
                      </form>
                    )}
                    {row.attempt ? (
                      <form action={resetSesiSiswa}>
                        <input type="hidden" name="examId" value={id} />
                        <input
                          type="hidden"
                          name="studentId"
                          value={row.student.id}
                        />

                        <SubmitButton
                          title="Gunakan ini jika siswa error/keluar sendiri"
                          pendingText="Mereset..."
                          className="text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-xl border border-red-100 transition-all active:scale-95 tracking-tighter"
                        >
                          Reset Sesi
                        </SubmitButton>
                      </form>
                    ) : (
                      <span className="text-xs font-bold text-gray-300 italic">
                        Belum Ada Sesi
                      </span>
                    )}
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
