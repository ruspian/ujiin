import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getStudentAuth } from "@/lib/getStudentAuth";
import { releasedResultRows } from "@/lib/student-results";
import { formatDayMonth } from "@/lib/formatDateTime";

export default async function NilaiSayaPage() {
  const student = await getStudentAuth();
  if (!student) redirect("/login-siswa");

  // Hanya milik siswa yang sedang login (id dari sesi), dan hanya jadwal yang sudah dibagikan guru.
  const attempts = await prisma.attempt.findMany({
    where: {
      studentId: student.id,
      status: "SUBMITTED",
      exam: { resultsReleasedAt: { not: null } },
    },
    select: {
      score: true,
      status: true,
      exam: {
        select: {
          id: true,
          parentExamId: true,
          startTime: true,
          resultsReleasedAt: true,
          subject: { select: { name: true } },
          examType: { select: { name: true } },
        },
      },
    },
  });
  const rows = releasedResultRows(attempts);

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-4 pb-16 pt-16">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
          <GraduationCap size={22} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nilai Saya</h1>
          <p className="text-xs font-semibold text-gray-500">
            {student.name} • {student.class.name}
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-gray-100">
          <p className="font-bold text-gray-800">Belum ada nilai</p>
          <p className="mt-1 text-sm text-gray-500">
            Nilai akan muncul di sini setelah guru membagikan hasil ujian.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs font-bold text-gray-500">
              <tr>
                <th className="px-4 py-3">Mata Pelajaran</th>
                <th className="px-4 py-3">Ujian</th>
                <th className="px-4 py-3 text-center">Nilai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => (
                <tr key={row.examId}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-gray-900">{row.subject}</p>
                    <p className="text-xs text-gray-400">{formatDayMonth(row.date)}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {row.examType}
                    {row.isMakeup && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-700">
                        susulan
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-lg font-bold text-teal-700">
                    {row.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
