"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";

type Result = { success: boolean; message: string };

export type SourceQuestion = {
  id: string;
  text: string;
  type: string;
  score: number;
  classNames: string[];
};

const MAX_LIST = 500;
const MAX_COPY = 300;

const parseClassIds = (raw: string): string[] => [
  ...new Set(
    raw
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean),
  ),
];

/** Guru harus mengampu mapel + semua kelas paket tujuan. */
const paketDenied = async (
  teacherId: string,
  subjectId: string,
  classIds: string[],
): Promise<string | null> => {
  if (!subjectId || classIds.length === 0) return "Paket soal tidak valid.";
  const count = await prisma.subjectAssignment.count({
    where: { teacherId, subjectId, classId: { in: classIds } },
  });
  return count === classIds.length
    ? null
    : "Akses ditolak: Anda tidak mengampu mapel/kelas ini.";
};

/** Soal milik guru di mapel ini pada jenis ujian sumber (mis. ASAS 2025). */
export async function getSoalSumber(
  subjectId: string,
  sourceTypeId: string,
): Promise<{ success: boolean; message?: string; data: SourceQuestion[] }> {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "GURU") {
    return { success: false, message: "Akses ditolak!", data: [] };
  }
  if (!subjectId || !sourceTypeId)
    return { success: false, message: "Pilihan tidak valid.", data: [] };

  const mengampu = await prisma.subjectAssignment.findFirst({
    where: { subjectId, teacherId: session.user.id },
    select: { id: true },
  });
  if (!mengampu)
    return { success: false, message: "Bukan mapel Anda.", data: [] };

  const rows = await prisma.question.findMany({
    where: { subjectId, examTypeId: sourceTypeId, authorId: session.user.id },
    select: {
      id: true,
      text: true,
      type: true,
      score: true,
      classes: { select: { class: { select: { name: true } } } },
    },
    orderBy: { createdAt: "asc" },
    take: MAX_LIST,
  });
  return {
    success: true,
    data: rows.map((r) => ({
      id: r.id,
      text: r.text,
      type: r.type,
      score: r.score,
      classNames: r.classes.map((c) => c.class.name),
    })),
  };
}

/**
 * Salin soal milik guru dari jenis ujian lain ke paket yang sedang dibuka
 * (mapel + jenis ujian + kelas tujuan). Soal asli tidak berubah, jadi ujian lama
 * tetap aman; salinan bebas diedit/dihapus.
 */
export async function ambilDariJenisLain(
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
  if (!typeId)
    return { success: false, message: "Jenis ujian tujuan tidak valid." };
  const classIds = parseClassIds(classIdsRaw);

  const denied = await paketDenied(session.user.id, subjectId, classIds);
  if (denied) return { success: false, message: denied };

  try {
    const source = await prisma.question.findMany({
      where: {
        id: { in: ids },
        subjectId,
        authorId: session.user.id,
        examTypeId: { not: typeId },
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
      return { success: false, message: "Soal sumber tidak ditemukan." };
    }

    // Tanpa transaksi interaktif: batas waktu bawaannya 5 detik, soal yang banyak
    // di database jarak jauh bisa melewatinya. Id dibuat di sini supaya cukup 2 query.
    const copies = source.map((q) => ({
      id: randomUUID(),
      type: q.type,
      text: q.text,
      score: q.score,
      options: q.options as Prisma.InputJsonValue,
      correctAnswer: q.correctAnswer,
      examTypeId: typeId,
      subjectId,
      authorId: session.user.id,
    }));
    await prisma.$transaction([
      prisma.question.createMany({ data: copies }),
      prisma.questionToClass.createMany({
        data: copies.flatMap((c) =>
          classIds.map((classId) => ({ questionId: c.id, classId })),
        ),
      }),
    ]);

    revalidatePath(`/guru/soal/${subjectId}`);
    return {
      success: true,
      message: `${source.length} soal berhasil disalin ke paket ini.`,
    };
  } catch (error) {
    console.error("AMBIL_DARI_JENIS_LAIN_ERROR:", error);
    const detail = error instanceof Error ? error.message.slice(-160) : "";
    return {
      success: false,
      message: `Gagal menyalin soal. Coba lagi.${detail ? ` [${detail}]` : ""}`,
    };
  }
}
