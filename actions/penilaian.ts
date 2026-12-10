"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { canTeacherAccessAttempt } from "@/lib/teacher-access";
import { redirect } from "next/navigation";
import {
  AnswersMap,
  EssayScores,
  clampEssayScore,
  gradeAttempt,
} from "@/lib/grading";

export async function simpanKoreksi(
  subjectId: string,
  examId: string,
  attemptId: string,
  formData: FormData,
) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "GURU") {
      return { success: false, message: "Akses ditolak!" };
    }

    const attempt = await prisma.attempt.findUnique({
      where: { id: attemptId },
      include: {
        student: { select: { classId: true } },
        exam: {
          include: {
            questions: {
              select: { id: true, type: true, score: true, correctAnswer: true },
            },
          },
        },
      },
    });

    if (!attempt || !attempt.exam || attempt.examId !== examId) {
      return { success: false, message: "Sesi ujian tidak valid!" };
    }

    // Hanya guru terkait (pembuat jadwal, pengawas, atau pengampu mapel di
    // kelas siswa) yang boleh mengubah nilai.
    const exam = attempt.exam;
    if (
      !(await canTeacherAccessAttempt(
        session.user.id,
        exam,
        attempt.student.classId,
      ))
    ) {
      return { success: false, message: "Akses ditolak!" };
    }

    // Nilai esai dari form: dibatasi 0..bobot soal, disimpan PER SOAL supaya
    // saat dibuka lagi nilai sebelumnya tidak kembali ke 0.
    const essayScores: EssayScores = {};
    for (const q of exam.questions) {
      if (q.type !== "ESSAY") continue;
      const raw = formData.get(`nilai_${q.id}`);
      if (raw === null || raw === "") continue;
      essayScores[q.id] = clampEssayScore(raw, q.score);
    }

    const prev = (attempt.essayScores as EssayScores | null) ?? {};
    const mergedEssay: EssayScores = { ...prev, ...essayScores };

    const result = gradeAttempt(
      exam.questions.map((q) => ({
        id: q.id,
        type: q.type,
        score: q.score,
        correctAnswer: q.correctAnswer,
      })),
      (attempt.answers as AnswersMap | null) ?? {},
      mergedEssay,
    );

    await prisma.attempt.update({
      where: { id: attemptId },
      data: {
        // Skala 0–100 (sebelumnya disimpan sebagai poin mentah sehingga
        // rekap dan nilai submit siswa tidak sama skalanya).
        score: result.percent,
        essayScores: mergedEssay as object,
      },
    });

    revalidatePath(`/guru/penilaian/${subjectId}/${examId}/${attemptId}`);
    revalidatePath(`/guru/penilaian/${subjectId}/${examId}`);
    revalidatePath(`/guru/rekap-nilai`);
  } catch (error) {
    console.error("Gagal menyimpan koreksi:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }

  redirect(`/guru/penilaian/${subjectId}/${examId}`);
}

/** Jumlah siswa yang sudah submit tetapi esainya belum dinilai penuh. */
async function countUngradedEssayAttempts(examId: string) {
  const essayIds = (
    await prisma.question.findMany({
      where: { exams: { some: { id: examId } }, type: "ESSAY" },
      select: { id: true },
    })
  ).map((q) => q.id);
  if (essayIds.length === 0) return 0;

  const attempts = await prisma.attempt.findMany({
    where: { examId, status: "SUBMITTED" },
    select: { essayScores: true },
  });
  return attempts.filter((a) => {
    const graded = (a.essayScores as EssayScores | null) ?? {};
    return essayIds.some((id) => graded[id] === undefined);
  }).length;
}

/**
 * Bagikan nilai satu jadwal ke siswa (halaman "Nilai Saya"), atau tarik kembali.
 * Hanya guru pengampu mapel (atau admin). Bila masih ada esai belum dinilai,
 * pembagian butuh konfirmasi (`force`).
 */
export async function setNilaiDibagikan(examId: string, release: boolean, force = false) {
  try {
    const session = await auth();
    const user = session?.user;
    if (!user?.id || (user.role !== "GURU" && user.role !== "ADMIN")) {
      return { success: false, message: "Akses ditolak!" };
    }

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { id: true, title: true, subjectId: true, endTime: true },
    });
    if (!exam) return { success: false, message: "Jadwal tidak ditemukan!" };

    if (user.role === "GURU" && !(await canTeacherAccessAttempt(user.id, exam))) {
      return { success: false, message: "Akses ditolak!" };
    }

    // Nilai tidak boleh tampil saat ujian masih berjalan (jawaban/nilai bocor
    // ke siswa yang belum selesai).
    if (release) {
      const ongoing = await prisma.attempt.count({ where: { examId, status: "ONGOING" } });
      if (exam.endTime.getTime() > Date.now() || ongoing > 0) {
        return {
          success: false,
          message:
            ongoing > 0
              ? `Masih ada ${ongoing} siswa yang sedang mengerjakan. Bagikan nilai setelah semuanya selesai.`
              : "Ujian belum berakhir. Bagikan nilai setelah jadwal selesai.",
        };
      }
    }

    if (release && !force) {
      const ungraded = await countUngradedEssayAttempts(examId);
      if (ungraded > 0) {
        return {
          success: false,
          needsConfirm: true,
          message: `${ungraded} siswa masih punya esai yang belum dinilai. Bagikan tetap?`,
        };
      }
    }

    await prisma.exam.update({
      where: { id: examId },
      data: { resultsReleasedAt: release ? new Date() : null },
    });
    revalidatePath("/guru/penilaian");
    revalidatePath("/siswa/nilai");
    return {
      success: true,
      message: release ? "Nilai dibagikan ke siswa." : "Nilai ditarik kembali.",
    };
  } catch (error) {
    console.error("SET_NILAI_DIBAGIKAN_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}
