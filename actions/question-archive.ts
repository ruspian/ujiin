"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";

type Result = { success: boolean; message: string };

const MAX_COPY = 300;

/** Guru pengampu mapel + semua kelas paket. Mengembalikan pesan gagal, atau null bila boleh. */
const checkPaketAccess = async (
  teacherId: string,
  subjectId: string,
  classIds: string[],
): Promise<string | null> => {
  if (!subjectId || classIds.length === 0) return "Paket soal tidak valid.";
  const assignments = await prisma.subjectAssignment.count({
    where: { teacherId, subjectId, classId: { in: classIds } },
  });
  if (assignments !== classIds.length) {
    return "Akses ditolak: Anda tidak mengampu mapel/kelas ini.";
  }
  return null;
};

const parseClassIds = (raw: string): string[] => [
  ...new Set(
    raw
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean),
  ),
];

/**
 * Arsipkan soal MILIK guru ini di satu paket (mapel + jenis ujian + kelas), mis. di akhir semester.
 * Soal yang sudah dipakai ujian lama tetap utuh di ujian itu; hanya ujian BARU yang tidak
 * memakainya lagi.
 */
export async function arsipkanPaket(formData: FormData): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "GURU") {
    return { success: false, message: "Akses ditolak!" };
  }
  const subjectId = String(formData.get("subjectId") ?? "");
  const typeId = String(formData.get("typeId") ?? "");
  const classIds = parseClassIds(String(formData.get("classIds") ?? ""));
  if (!typeId) return { success: false, message: "Jenis ujian tidak valid." };

  const denied = await checkPaketAccess(session.user.id, subjectId, classIds);
  if (denied) return { success: false, message: denied };

  try {
    const result = await prisma.question.updateMany({
      where: {
        subjectId,
        examTypeId: typeId,
        authorId: session.user.id,
        archivedAt: null,
        classes: { some: { classId: { in: classIds } } },
      },
      data: { archivedAt: new Date() },
    });
    revalidatePath(`/guru/soal/${subjectId}`);
    if (result.count === 0) {
      return {
        success: false,
        message: "Tidak ada soal aktif milik Anda di paket ini.",
      };
    }
    return {
      success: true,
      message: `${result.count} soal dipindahkan ke arsip.`,
    };
  } catch (error) {
    console.error("ARSIPKAN_PAKET_ERROR:", error);
    return { success: false, message: "Gagal mengarsipkan soal. Coba lagi." };
  }
}

/**
 * Ambil soal arsip ke paket aktif sebagai SALINAN baru (arsip asli tidak berubah, sehingga
 * hasil ujian lama tetap aman). Salinan dimiliki guru yang mengambil.
 */
export async function ambilDariArsip(
  ids: string[],
  subjectId: string,
  typeId: string,
  classIdsRaw: string,
): Promise<Result> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "GURU") {
    return { success: false, message: "Akses ditolak!" };
  }
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_COPY) {
    return { success: false, message: `Pilih 1 sampai ${MAX_COPY} soal.` };
  }
  const classIds = parseClassIds(classIdsRaw);
  if (!typeId) return { success: false, message: "Jenis ujian tidak valid." };

  const denied = await checkPaketAccess(session.user.id, subjectId, classIds);
  if (denied) return { success: false, message: denied };

  try {
    const source = await prisma.question.findMany({
      where: {
        id: { in: ids },
        subjectId,
        examTypeId: typeId,
        archivedAt: { not: null },
        classes: { some: { classId: { in: classIds } } },
      },
      select: {
        type: true,
        text: true,
        score: true,
        options: true,
        correctAnswer: true,
      },
    });
    if (source.length === 0) {
      return { success: false, message: "Soal arsip tidak ditemukan." };
    }

    await prisma.$transaction(async (tx) => {
      for (const q of source) {
        const copy = await tx.question.create({
          data: {
            type: q.type,
            text: q.text,
            score: q.score,
            options: q.options as Prisma.InputJsonValue,
            correctAnswer: q.correctAnswer,
            examTypeId: typeId,
            subjectId,
            authorId: session.user.id,
          },
          select: { id: true },
        });
        await tx.questionToClass.createMany({
          data: classIds.map((classId) => ({ questionId: copy.id, classId })),
        });
      }
    });

    revalidatePath(`/guru/soal/${subjectId}`);
    return {
      success: true,
      message: `${source.length} soal diambil dari arsip ke paket aktif.`,
    };
  } catch (error) {
    console.error("AMBIL_DARI_ARSIP_ERROR:", error);
    return {
      success: false,
      message: "Gagal mengambil soal dari arsip. Coba lagi.",
    };
  }
}
