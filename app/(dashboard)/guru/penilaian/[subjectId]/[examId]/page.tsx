import { prisma } from "@/lib/prisma";
import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ChevronLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  FileEdit,
  Eye,
} from "lucide-react";
import BagikanNilaiButton from "@/components/layout/penilaian/BagikanNilaiButton";
import { onlyParticipants } from "@/lib/exam-participants";
import DocActionButtons from "@/components/layout/penilaian/DocActionButtons";
import { getHasilKelasDokumen } from "@/actions/cetak";

export default async function DaftarPesertaKoreksiPage({
  params,
}: {
  params: Promise<{ subjectId: string; examId: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "GURU") redirect("/login");

  const resolvedParams = await params;
  const subjectId = resolvedParams.subjectId;
  const examId = resolvedParams.examId;

  await finalizeExpiredAttempts({ examIds: [examId] });

  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      subject: true,
      examType: true,
      participants: { select: { id: true } },
      classes: {
        include: {
          students: {
            where: {
              OR: [
                { status: "ACTIVE" },
                { attempts: { some: { examId: examId } } },
              ],
            },
            orderBy: { name: "asc" },
            include: {
              // daftar hanya butuh status & nilai; jawaban/log pelanggaran (JSON besar) tidak ikut
              attempts: {
                where: { examId: examId },
                select: { id: true, status: true, score: true },
              },
            },
          },
        },
        orderBy: { name: "asc" },
      },
    },
  });

  // Siswa yang sudah pindah ke kelas lain tetapi pernah mengerjakan ujian ini
  // (mis. pindah jurusan setelah ujian). Tanpa ini esainya tidak bisa dikoreksi.
  const movedStudents = exam
    ? await prisma.student.findMany({
        where: {
          classId: { notIn: exam.classes.map((c) => c.id) },
          attempts: { some: { examId } },
        },
        orderBy: { name: "asc" },
        include: {
          attempts: { where: { examId }, select: { id: true, status: true, score: true } },
          class: { select: { name: true } },
        },
      })
    : [];

  if (!exam) {
    return (
      <div className="p-8 text-center bg-red-50 rounded-2xl border border-red-100 max-w-2xl mx-auto mt-10">
        <h2 className="text-red-600 font-bold text-lg">
          Jadwal Ujian tidak ditemukan!
        </h2>
        <Link
          href={`/guru/penilaian/${subjectId}`}
          className="text-blue-600 hover:underline mt-2 inline-block font-medium"
        >
          Kembali ke Daftar Ujian
        </Link>
      </div>
    );
  }

  // Hanya kelas yang diampu guru ini (atau semua kelas bila pengawas ujian)
  const myAssignments = await prisma.subjectAssignment.findMany({
    where: { subjectId: exam.subjectId, teacherId: session.user.id },
    select: { classId: true },
  });
  const myClassIds = new Set(myAssignments.map((a) => a.classId));
  const isSupervisor = exam.supervisorId === session.user.id;
  const visibleClasses = (
    isSupervisor ? exam.classes : exam.classes.filter((c) => myClassIds.has(c.id))
  ).map((c) => ({
    ...c,
    // jadwal susulan: hanya peserta terdaftar yang ditampilkan
    students: onlyParticipants(c.students, exam.participants),
  }));

  const movedGroup = onlyParticipants(
    movedStudents.map((s) => ({ ...s, name: `${s.name} (kini ${s.class.name})` })),
    exam.participants,
  );
  const hasAccess = visibleClasses.length > 0;
  const groups: Array<{ id: string; name: string; isMoved: boolean; students: typeof visibleClasses[number]["students"] }> = [
    ...visibleClasses.map((c) => ({ id: c.id, name: `Kelas ${c.name}`, isMoved: false, students: c.students })),
    ...(hasAccess && movedGroup.length > 0
      ? [{ id: "pindah-kelas", name: "Siswa Pindah Kelas", isMoved: true, students: movedGroup as typeof visibleClasses[number]["students"] }]
      : []),
  ];

  if (visibleClasses.length === 0) {
    return (
      <div className="p-8 text-center bg-red-50 rounded-2xl border border-red-100 max-w-2xl mx-auto mt-10">
        <h2 className="text-red-600 font-bold text-lg">Akses ditolak!</h2>
        <p className="text-sm text-red-500 mt-1">
          Anda bukan guru pengampu / pengawas untuk ujian ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <Link
              href={`/guru/penilaian/${subjectId}`} // 🔥 Link kembali yang bener ke halaman subject
              className="inline-flex items-center gap-1 text-sm font-bold text-gray-500 hover:text-blue-600 transition-colors mb-3"
            >
              <ChevronLeft size={16} /> Kembali ke Daftar Ujian
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 leading-tight">
              {exam.title}
            </h1>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold border border-blue-100">
                {exam.subject.name}
              </span>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100">
                {exam.examType.name}
              </span>
            </div>
          </div>
          <BagikanNilaiButton
            examId={examId}
            releasedAt={exam.resultsReleasedAt?.toISOString() ?? null}
          />
        </div>
      </div>

      <div className="space-y-8">
        {groups.map((cls) => (
          <div
            key={cls.id}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex flex-wrap justify-between items-center gap-3">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                {cls.name}
                <span className="text-xs font-bold bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                  {cls.students.length} Siswa
                </span>
              </h2>
              {!cls.isMoved && (
              <DocActionButtons
                compact
                title={`Hasil ${exam.title} - ${cls.name}`}
                fileName={`Hasil_${exam.title}_${cls.name}`}
                loadDoc={getHasilKelasDokumen.bind(null, examId, cls.id)}
              />
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-gray-100 text-xs text-gray-500 font-bold">
                    <th className="px-6 py-4">No</th>
                    <th className="px-6 py-4">Nama Siswa</th>
                    <th className="px-6 py-4">NISN</th>
                    <th className="px-6 py-4 text-center">Status</th>
                    <th className="px-6 py-4 text-center">Nilai PG</th>
                    <th className="px-6 py-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {cls.students.map((student, index) => {
                    const attempt = student.attempts[0];

                    let statusBadge = (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-bold border border-gray-200">
                        <XCircle size={12} /> BELUM MULAI
                      </span>
                    );

                    if (attempt?.status === "ONGOING") {
                      statusBadge = (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-50 text-yellow-700 text-xs font-bold border border-yellow-200 animate-pulse">
                          <Clock size={12} /> MENGERJAKAN
                        </span>
                      );
                    } else if (attempt?.status === "CHEATED") {
                      statusBadge = (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold border border-red-200">
                          <AlertTriangle size={12} /> DISKUALIFIKASI
                        </span>
                      );
                    } else if (attempt?.status === "SUBMITTED") {
                      statusBadge = (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                          <CheckCircle2 size={12} /> SELESAI
                        </span>
                      );
                    }

                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-gray-50/50 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-gray-500">
                          {index + 1}
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-bold text-gray-900">
                            {student.name}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-500">
                          {student.nisn}
                        </td>
                        <td className="px-6 py-4 text-center">{statusBadge}</td>
                        <td className="px-6 py-4 text-center">
                          <span
                            className={`text-sm font-bold ${attempt?.score !== null && attempt?.score !== undefined ? "text-blue-600" : "text-gray-400"}`}
                          >
                            {attempt?.score !== null &&
                            attempt?.score !== undefined
                              ? Math.round(attempt.score)
                              : "-"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {attempt &&
                            (attempt.status === "SUBMITTED" ||
                              attempt.status === "CHEATED") ? (
                              <>
                                <Link
                                  href={`/guru/penilaian/${subjectId}/${examId}/${attempt.id}/view`}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-bold transition-all shadow-sm"
                                  title="Lihat lembar jawaban siswa"
                                >
                                  <Eye size={14} /> Lihat
                                </Link>

                                <Link
                                  href={`/guru/penilaian/${subjectId}/${examId}/${attempt.id}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                                >
                                  <FileEdit size={14} /> Koreksi
                                </Link>
                              </>
                            ) : (
                              <>
                                <button
                                  disabled
                                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-400 rounded-xl text-xs font-bold cursor-not-allowed"
                                >
                                  <Eye size={14} /> Lihat
                                </button>

                                <button
                                  disabled
                                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 text-gray-400 rounded-xl text-xs font-bold cursor-not-allowed"
                                >
                                  <FileEdit size={14} /> Koreksi
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {cls.students.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-gray-500 text-sm font-medium"
                      >
                        Tidak ada siswa di kelas ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
