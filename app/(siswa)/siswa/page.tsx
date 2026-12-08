import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BookOpen, CalendarX, User } from "lucide-react";
import { AttemptStatus } from "@prisma/client";
import { getStudentAuth } from "@/lib/getStudentAuth";
import ApkUpdateBanner from "@/components/layout/shared/ApkUpdateBanner";
import ClientFormToken from "@/components/layout/ujian/ClientFormToken";
import AbsenSiswa from "@/components/layout/ujian/AbsenSiswa";

const PESAN_ERROR: Record<string, string> = {
  pelanggaran:
    "Sesi ujian Anda dihentikan karena terdeteksi pelanggaran. Hubungi pengawas ujian.",
  wajib_app:
    "Ujian ini hanya bisa dikerjakan lewat aplikasi Ujiin (APK). Instal dan buka aplikasinya dulu.",
  perangkat:
    "Perangkat Anda tidak memenuhi syarat ujian (mode pengembang/USB debugging aktif atau perangkat di-root). Nonaktifkan lalu coba lagi.",
};

export default async function StudentPortal({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const pesanError = error ? PESAN_ERROR[error] : undefined;

  const student = await getStudentAuth();

  if (!student) {
    redirect("/login-siswa");
  }

  const now = new Date();

  const activeExam = await prisma.exam.findFirst({
    where: {
      status: "PUBLISHED",
      classes: { some: { id: student.classId } },
      startTime: { lte: now },
      endTime: { gte: now },

      AND: [
        {
          OR: [
            { subject: { religionId: null } },
            { subject: { religionId: student.religionId } },
          ],
        },
        // jadwal susulan hanya untuk siswa yang terdaftar di daftar pesertanya
        {
          OR: [
            { participants: { none: {} } },
            { participants: { some: { id: student.id } } },
          ],
        },
      ],
    },
    include: {
      subject: true,
      examType: true,
    },
    orderBy: { startTime: "asc" },
  });

  if (!activeExam) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
        <div className="flex flex-col items-center text-center p-8 bg-white rounded-2xl shadow-xl ring-1 ring-gray-100 max-w-md">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <CalendarX size={28} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Belum Ada Ujian
          </h2>
          <p className="text-sm text-gray-500">
            Saat ini tidak ada jadwal ujian yang aktif untuk kelas{" "}
            <span className="font-bold text-gray-700">
              {student.class.name}
            </span>
            .
          </p>
          <div className="mt-6 w-full">
            <AbsenSiswa />
          </div>
        </div>
      </div>
    );
  }

  const attempt = await prisma.attempt.findUnique({
    where: {
      studentId_examId: {
        studentId: student.id,
        examId: activeExam.id,
      },
    },
  });

  if (attempt?.status === AttemptStatus.SUBMITTED) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
        <div className="flex flex-col items-center text-center p-8 bg-white rounded-2xl shadow-xl ring-1 ring-gray-100 max-w-md">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <BookOpen size={28} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Ujian Selesai!
          </h2>
          <p className="text-sm text-gray-500">
            Anda telah menyelesaikan ujian{" "}
            <span className="font-bold text-gray-700">
              {activeExam.subject.name}
            </span>
            . Silakan isi absen kehadiran, lalu tunggu arahan pengawas.
          </p>
          <div className="mt-6 w-full">
            <AbsenSiswa />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 animate-in fade-in zoom-in-95 duration-500">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md">
          <BookOpen size={24} />
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">
          Uji<span className="text-teal-600">in</span>
        </h1>
      </div>

      <div className="w-full max-w-md">
        <ApkUpdateBanner />
      </div>

      <div className="w-full max-w-md mb-4 flex items-center gap-3 rounded-2xl bg-white p-4 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
          <User size={20} />
        </div>
        <div>
          <h4 className="text-sm font-bold text-gray-800">{student.name}</h4>
          <p className="text-xs font-semibold text-gray-500">
            {student.class.name} • {student.nisn}
          </p>
        </div>
      </div>

      {pesanError && (
        <div
          role="alert"
          className="w-full max-w-md mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
        >
          {pesanError}
        </div>
      )}

      <div className="w-full max-w-md mb-4">
        <AbsenSiswa />
      </div>

      <ClientFormToken
        examId={activeExam.id}
        studentId={student.id}
        subjectName={activeExam.subject.name}
        examTypeName={activeExam.examType.name}
        resume={attempt?.status === AttemptStatus.ONGOING}
      />
    </div>
  );
}
