"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isRateLimited, recordFailure } from "@/lib/rate-limit";
import {
  AiRequestError,
  aiRequestSchema,
  buildPrompt,
  callAi,
  getAiConfig,
  parseAiResponse,
} from "@/lib/ai-questions";
import type { ExcelRow } from "@/types/question";

/** Batas pemakaian per guru: menjaga kuota API gratis dan mencegah penyalahgunaan. */
const AI_HOURLY_LIMIT = 15;
const HOUR_MS = 60 * 60 * 1000;

export type AiDraftResult =
  | { success: true; rows: ExcelRow[]; skipped: string[] }
  | { success: false; message: string };

export async function generateAiQuestions(input: unknown): Promise<AiDraftResult> {
  const session = await auth();
  if (!session || session.user.role !== "GURU") {
    return { success: false, message: "Akses ditolak." };
  }

  const config = getAiConfig();
  if (!config) {
    return { success: false, message: "Fitur AI belum diaktifkan oleh admin." };
  }

  const parsed = aiRequestSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message ?? "Isian tidak valid." };
  }
  const req = parsed.data;

  // Guru hanya boleh membuat soal untuk mapel yang diampunya.
  const assignment = await prisma.subjectAssignment.findFirst({
    where: { teacherId: session.user.id, subjectId: req.subjectId },
    select: { subject: { select: { name: true } } },
  });
  if (!assignment) return { success: false, message: "Anda tidak mengampu mapel ini." };

  const limitKey = `ai-soal:${session.user.id}`;
  if (await isRateLimited(limitKey, AI_HOURLY_LIMIT)) {
    return {
      success: false,
      message: `Batas ${AI_HOURLY_LIMIT} kali pembuatan per jam tercapai. Coba lagi nanti.`,
    };
  }
  // Setiap pemanggilan dihitung (berhasil atau gagal) agar kuota API tidak terkuras.
  await recordFailure(limitKey, HOUR_MS);

  try {
    const raw = await callAi(config, buildPrompt(req, assignment.subject.name));
    const draft = parseAiResponse(raw, req, 10);
    return { success: true, rows: draft.rows, skipped: draft.skipped };
  } catch (error) {
    if (error instanceof AiRequestError) return { success: false, message: error.message };
    console.error("AI_GENERATE_ERROR:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Gagal membuat soal. Coba lagi.",
    };
  }
}
