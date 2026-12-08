import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import AttemptSummaryHeader from "@/components/layout/penilaian/answer-review/AttemptSummaryHeader";
import QuestionReviewCard from "@/components/layout/penilaian/answer-review/QuestionReviewCard";
import {
  buildStudentWorkBlocks,
  type WorkQuestion,
} from "@/lib/student-work-report";
import type { AnswerValue as GradingAnswer } from "@/lib/grading";
import { parseStudentAnswers } from "@/lib/student-answers";

export default async function ViewJawabanSiswaPage({
  params,
}: {
  params: Promise<{ subjectId: string; examId: string; attemptId: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "GURU") redirect("/login");

  const resolvedParams = await params;
  const { subjectId, examId, attemptId } = resolvedParams;

  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      student: { include: { class: true } },
      exam: {
        include: {
          subject: true,
          questions: {
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });

  if (!attempt) {
    return (
      <div className="p-8 text-center bg-red-50 rounded-2xl border border-red-100 max-w-2xl mx-auto mt-10">
        <h2 className="text-red-600 font-bold text-lg">
          Data Ujian Siswa tidak ditemukan!
        </h2>
        <Link
          href={`/guru/penilaian/${subjectId}/${examId}`}
          className="text-blue-600 hover:underline mt-2 inline-block font-medium"
        >
          Kembali ke Daftar Peserta
        </Link>
      </div>
    );
  }

  // Hanya guru pengampu mapel di kelas siswa (atau pengawas ujian ini) yang boleh
  // melihat jawaban siswa. Dulu semua guru bisa membuka lewat ID.
  const [assignment, isSupervisor] = await Promise.all([
    prisma.subjectAssignment.findUnique({
      where: {
        subjectId_classId: {
          subjectId: attempt.exam.subjectId,
          classId: attempt.student.classId,
        },
      },
      select: { teacherId: true },
    }),
    prisma.exam.count({
      where: { id: attempt.examId, supervisorId: session.user.id },
    }),
  ]);
  if (assignment?.teacherId !== session.user.id && isSupervisor === 0) {
    return (
      <div className="p-8 text-center bg-red-50 rounded-2xl border border-red-100 max-w-2xl mx-auto mt-10">
        <h2 className="text-red-600 font-bold text-lg">Akses ditolak!</h2>
        <p className="text-sm text-red-500 mt-1">
          Anda bukan guru pengampu / pengawas untuk siswa ini.
        </p>
      </div>
    );
  }

  const studentAnswers = parseStudentAnswers(attempt.answers);
  const backHref = `/guru/penilaian/${subjectId}/${examId}`;

  const reportBlocks = buildStudentWorkBlocks({
    studentName: attempt.student.name,
    nisn: attempt.student.nisn,
    className: attempt.student.class?.name ?? "-",
    examTitle: attempt.exam.title,
    subjectName: attempt.exam.subject.name,
    status: attempt.status,
    score: attempt.score,
    answers: studentAnswers as Record<string, GradingAnswer>,
    essayScores: (attempt.essayScores as Record<string, number> | null) ?? null,
    questions: attempt.exam.questions.map(
      (q): WorkQuestion => ({
        id: q.id,
        type: q.type,
        score: q.score,
        correctAnswer: q.correctAnswer,
        text: q.text,
        options: q.options,
      }),
    ),
  });

  return (
    <div className="space-y-6 pb-10">
      <AttemptSummaryHeader
        backHref={backHref}
        studentName={attempt.student.name}
        nisn={attempt.student.nisn}
        examTitle={attempt.exam.title}
        status={attempt.status}
        score={attempt.score}
        blocks={reportBlocks}
      />

      <div className="space-y-6">
        {attempt.exam.questions.map((q, index) => (
          <QuestionReviewCard
            key={q.id}
            number={index + 1}
            question={q}
            answer={studentAnswers[q.id]}
          />
        ))}
      </div>
    </div>
  );
}
