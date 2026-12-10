"use server";

import { validateExcelQuestion } from "@/lib/question-import";
import { findLockingExam, lockedMessage, changesScoring } from "@/lib/question-lock";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { QuestionFormValues, questionSchema } from "@/schemas/questionSchema";
import { ExcelRow } from "@/types/question";
import { Prisma, QuestionType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { parseExcelQuestion } from "@/lib/question-import";

export async function createQuestion(payload: QuestionFormValues) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "GURU") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Guru yang dapat membuat soal.",
      };
    }

    const questionValidation = questionSchema.safeParse(payload);
    if (!questionValidation.success) {
      return {
        success: false,
        message: questionValidation.error.issues[0].message,
      };
    }

    const data = questionValidation.data;

    const assignments = await prisma.subjectAssignment.findMany({
      where: {
        teacherId: session.user.id,
        subjectId: data.subjectId,
        classId: { in: payload.classIds },
      },
    });

    if (assignments.length !== payload.classIds.length) {
      return {
        success: false,
        message:
          "Akses ilegal! Anda tidak ditugaskan di salah satu kelas terpilih.",
      };
    }

    await prisma.$transaction(async (tx) => {
      const newQuestion = await tx.question.create({
        data: {
          type: data.type,
          text: data.text,
          score: data.score,
          options: data.options,
          correctAnswer: data.correctAnswer,
          examTypeId: data.typeId,
          subjectId: data.subjectId,
          authorId: session.user.id,
        },
      });

      await tx.questionToClass.createMany({
        data: payload.classIds.map((cId) => ({
          questionId: newQuestion.id,
          classId: cId,
        })),
      });
    });

    revalidatePath(`/guru/soal/${data.subjectId}`);

    return {
      success: true,
      message: "Soal berhasil disimpan ke dalam Soal!",
    };
  } catch (error) {
    console.error("CREATE_QUESTION_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan pada server saat menyimpan soal.",
    };
  }
}

export async function importQuestions(payload: {
  subjectId: string;
  classIds: string[];
  typeId: string;
  questions: ExcelRow[];
}) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "GURU") {
      return { success: false, message: "Akses ditolak." };
    }

    const assignments = await prisma.subjectAssignment.findMany({
      where: {
        teacherId: session.user.id,
        subjectId: payload.subjectId,
        classId: { in: payload.classIds },
      },
    });

    if (assignments.length !== payload.classIds.length) {
      return {
        success: false,
        message: "Akses ilegal pada salah satu kelas terpilih!",
      };
    }

    // Periksa semua baris dulu: satu soal yang tidak bisa dijawab benar
    // membatalkan seluruh impor (dengan nomor baris), bukan baru ketahuan saat ujian.
    const problems: string[] = [];
    payload.questions.forEach((row, index) => {
      const problem = validateExcelQuestion(row, parseExcelQuestion(row));
      if (problem) problems.push(`Baris ${index + 2}: ${problem}`);
    });
    if (problems.length > 0) {
      return {
        success: false,
        message: `Impor dibatalkan. ${problems.slice(0, 5).join("; ")}${problems.length > 5 ? `; dan ${problems.length - 5} baris lain` : ""}.`,
      };
    }

    await prisma.$transaction(
      async (tx) => {
        for (const row of payload.questions) {
          const parsed = parseExcelQuestion(row);

          const newQuestion = await tx.question.create({
            data: {
              type: parsed.type,
              score: parsed.score,
              text: parsed.text,
              options: parsed.options as unknown as Prisma.InputJsonValue,
              correctAnswer: parsed.correctAnswer,
              examTypeId: payload.typeId,
              subjectId: payload.subjectId,
              authorId: session.user.id,
            },
          });

          await tx.questionToClass.createMany({
            data: payload.classIds.map((cId) => ({
              questionId: newQuestion.id,
              classId: cId,
            })),
          });
        }
      },
      {
        maxWait: 5000,
        timeout: 60000,
      },
    );

    revalidatePath(`/guru/soal/${payload.subjectId}`);
    return {
      success: true,
      message: `${payload.questions.length} soal berhasil di-import ke semua kelas!`,
    };
  } catch (error) {
    console.error("IMPORT_ERROR:", error);
    return {
      success: false,
      message:
        "Gagal import soal. Pastikan format Excel sesuai template atau coba bagi file menjadi beberapa bagian.",
    };
  }
}

export async function updateQuestion(
  questionId: string,
  payload: QuestionFormValues,
) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "GURU") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Guru yang dapat mengedit soal.",
      };
    }

    const questionValidation = questionSchema.safeParse(payload);
    if (!questionValidation.success) {
      return {
        success: false,
        message: questionValidation.error.issues[0].message,
      };
    }

    const data = questionValidation.data;

    // Pastikan soal ada dan milik guru yang sedang login
    const existing = await prisma.question.findUnique({
      where: { id: questionId },
    });
    if (!existing || existing.authorId !== session.user.id)
      return {
        success: false,
        message: "Akses ditolak. Anda tidak berhak mengedit soal ini!",
      };

    // Soal yang sedang dipakai ujian berjalan/sudah dikerjakan: teks boleh
    // diperbaiki (salah ketik), tetapi hal yang memengaruhi nilai dikunci.
    const locking = await findLockingExam([questionId]);
    if (locking) {
      const existingOptions = Array.isArray(existing.options) ? existing.options.length : 0;
      const nextOptions = Array.isArray(data.options) ? data.options.length : 0;
      if (
        changesScoring(
          { type: existing.type, score: existing.score, correctAnswer: existing.correctAnswer, optionCount: existingOptions },
          { type: data.type, score: data.score, correctAnswer: data.correctAnswer, optionCount: nextOptions },
        )
      ) {
        return {
          success: false,
          message: `${lockedMessage(locking, "ubah")} Yang masih bisa diperbaiki hanya teks soal dan teks pilihan.`,
        };
      }
    }

    // Sama seperti saat membuat soal: guru hanya boleh menempatkan soal di
    // mapel & kelas yang memang ditugaskan kepadanya (sebelumnya tidak dicek).
    const classIds = [...new Set(data.classIds)];
    const assignments = await prisma.subjectAssignment.findMany({
      where: {
        teacherId: session.user.id,
        subjectId: data.subjectId,
        classId: { in: classIds },
      },
    });
    if (assignments.length !== classIds.length) {
      return {
        success: false,
        message:
          "Akses ilegal! Anda tidak ditugaskan di salah satu kelas terpilih.",
      };
    }

    await prisma.$transaction(async (tx) => {
      // Update data
      await tx.question.update({
        where: { id: questionId },
        data: {
          type: data.type,
          text: data.text,
          score: data.score,
          options: data.options,
          correctAnswer: data.correctAnswer,
          examTypeId: data.typeId,
          subjectId: data.subjectId,
        },
      });

      // Hapus relasi lama, buat relasi baru
      await tx.questionToClass.deleteMany({ where: { questionId } });
      await tx.questionToClass.createMany({
        data: data.classIds.map((cId) => ({ questionId, classId: cId })),
      });
    });

    revalidatePath(`/guru/soal/${data.subjectId}`);

    return {
      success: true,
      message: "Soal berhasil diperbarui!",
    };
  } catch (error: unknown) {
    // Pesan error mentah (mis. dari database) tidak dikirim ke browser.
    console.error("UPDATE_QUESTION_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan pada server saat memperbarui soal.",
    };
  }
}

export async function deleteQuestion(questionId: string) {
  try {
    const session = await auth();
    if (!session || session.user.role !== "GURU") {
      return {
        success: false,
        message: "Akses ditolak. Hanya Guru yang dapat menghapus soal.",
      };
    }

    const existingQuestion = await prisma.question.findUnique({
      where: { id: questionId },
      select: {
        authorId: true,
        subjectId: true,
        examTypeId: true,
      },
    });

    if (!existingQuestion) {
      return { success: false, message: "Soal tidak ditemukan." };
    }

    if (existingQuestion.authorId !== session.user.id) {
      return {
        success: false,
        message: "Akses ditolak. Anda tidak berhak menghapus soal ini.",
      };
    }

    const locking = await findLockingExam([questionId]);
    if (locking) return { success: false, message: lockedMessage(locking, "hapus") };

    await prisma.question.delete({
      where: { id: questionId },
    });

    revalidatePath(`/guru/soal/${existingQuestion.subjectId}`);

    return { success: true, message: "Soal berhasil dihapus!" };
  } catch (error: unknown) {
    console.error("DELETE_QUESTION_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan pada server saat menghapus soal.",
    };
  }
}

export async function deleteManyQuestions(ids: string[]) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "GURU") {
    return { success: false, message: "Akses ditolak!" };
  }
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500) {
    return { success: false, message: "Daftar soal tidak valid." };
  }

  try {
    const mine = await prisma.question.findMany({
      where: { id: { in: ids }, authorId: session.user.id },
      select: { id: true },
    });
    const locking = await findLockingExam(mine.map((q) => q.id));
    if (locking) return { success: false, message: lockedMessage(locking, "hapus") };

    // Hanya soal milik guru ini (sebelumnya soal guru lain ikut terhapus).
    const result = await prisma.question.deleteMany({
      where: {
        id: { in: ids },
        authorId: session.user.id,
      },
    });

    revalidatePath("/guru/soal", "layout");
    return {
      success: true,
      message: `${result.count} soal berhasil dihapus sekaligus!`,
    };
  } catch (error) {
    console.error(error);
    return { success: false, message: "Gagal menghapus beberapa soal." };
  }
}
