import { z } from "zod";
import type { ExcelRow } from "@/types/question";
import { parseExcelQuestion, validateExcelQuestion } from "@/lib/question-import";

export const AI_QUESTION_TYPES = [
  "MULTIPLE_CHOICE",
  "MULTIPLE_CHOICE_COMPLEX",
  "TRUE_FALSE",
  "ESSAY",
] as const;
export type AiQuestionType = (typeof AI_QUESTION_TYPES)[number];

export const AI_LEVELS = ["mudah", "sedang", "sulit"] as const;
export type AiLevel = (typeof AI_LEVELS)[number];

export const AI_MAX_QUESTIONS = 10;
export const AI_MAX_MATERIAL_CHARS = 6000;

export const aiRequestSchema = z.object({
  subjectId: z.string().min(1),
  topic: z.string().trim().min(3, "Isi topik minimal 3 huruf.").max(200),
  material: z.string().max(AI_MAX_MATERIAL_CHARS, "Materi terlalu panjang.").optional(),
  count: z.coerce.number().int().min(1).max(AI_MAX_QUESTIONS),
  type: z.enum(AI_QUESTION_TYPES),
  level: z.enum(AI_LEVELS),
  optionCount: z.coerce.number().int().min(3).max(5).default(4),
});
export type AiRequest = z.infer<typeof aiRequestSchema>;

const TYPE_GUIDE: Record<AiQuestionType, string> = {
  MULTIPLE_CHOICE: "pilihan ganda dengan tepat satu jawaban benar; 'kunci' berisi satu huruf (mis. \"B\")",
  MULTIPLE_CHOICE_COMPLEX:
    "pilihan ganda kompleks dengan dua atau lebih jawaban benar; 'kunci' berisi huruf dipisah koma (mis. \"A,C\")",
  TRUE_FALSE: "pernyataan benar/salah; 'opsi' dikosongkan; 'kunci' berisi \"BENAR\" atau \"SALAH\"",
  ESSAY: "esai/uraian singkat; 'opsi' dikosongkan; 'kunci' dikosongkan",
};

export const buildPrompt = (req: AiRequest, subjectName: string): { system: string; user: string } => {
  const needsOptions = req.type === "MULTIPLE_CHOICE" || req.type === "MULTIPLE_CHOICE_COMPLEX";
  const system = [
    "Kamu adalah asisten pembuat soal ujian sekolah di Indonesia.",
    "Tulis dalam Bahasa Indonesia yang baku. Jangan memakai LaTeX; tulis simbol matematika dengan teks biasa.",
    "Soal harus jelas, tidak ambigu, hanya punya jawaban benar sesuai kunci, dan sesuai tingkat siswa sekolah.",
    "Balas HANYA dengan JSON valid tanpa teks lain, berbentuk:",
    '{"soal":[{"teks":"...","opsi":["...","..."],"kunci":"..."}]}',
    "Isi 'opsi' dengan teks pilihan tanpa awalan huruf (jangan tulis 'A.' di depan).",
  ].join("\n");

  const user = [
    `Mata pelajaran: ${subjectName}`,
    `Topik: ${req.topic}`,
    `Jumlah soal: ${req.count}`,
    `Jenis soal: ${TYPE_GUIDE[req.type]}`,
    needsOptions ? `Jumlah pilihan per soal: ${req.optionCount}` : "",
    `Tingkat kesulitan: ${req.level}`,
    req.material?.trim()
      ? `Buat soal berdasarkan materi berikut (jangan keluar dari materi ini):\n"""\n${req.material.trim()}\n"""`
      : "Gunakan pengetahuan umum kurikulum yang sesuai topik.",
  ]
    .filter(Boolean)
    .join("\n");

  return { system, user };
};

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const aiItemSchema = z.object({
  teks: z.string().trim().min(3).max(2000),
  opsi: z.array(z.string().trim().max(500)).max(5).optional().default([]),
  kunci: z.union([z.string(), z.number()]).optional().default(""),
});

/** Ambil objek JSON dari balasan AI (bisa dibungkus ```json ... ```). */
const extractJson = (raw: string): unknown => {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("Balasan AI bukan JSON.");
    return JSON.parse(cleaned.slice(start, end + 1));
  }
};

export type AiDraft = { rows: ExcelRow[]; skipped: string[] };

/** Ubah balasan AI menjadi baris soal yang sudah divalidasi seperti import Excel. */
export const parseAiResponse = (raw: string, req: Pick<AiRequest, "type">, score: number): AiDraft => {
  const json = extractJson(raw) as { soal?: unknown };
  const items = Array.isArray(json?.soal) ? json.soal : Array.isArray(json) ? (json as unknown[]) : [];
  if (items.length === 0) throw new Error("AI tidak menghasilkan soal.");

  const rows: ExcelRow[] = [];
  const skipped: string[] = [];

  items.slice(0, AI_MAX_QUESTIONS).forEach((item, index) => {
    const parsedItem = aiItemSchema.safeParse(item);
    if (!parsedItem.success) {
      skipped.push(`Soal ${index + 1}: format tidak lengkap`);
      return;
    }
    const { teks, opsi, kunci } = parsedItem.data;
    const row: ExcelRow = {
      Tipe_Soal: req.type,
      Teks_Soal: escapeHtml(teks),
      Skor: score,
    };
    if (req.type === "MULTIPLE_CHOICE" || req.type === "MULTIPLE_CHOICE_COMPLEX") {
      opsi.forEach((text, i) => {
        if (text) row[`Opsi_${"ABCDE"[i]}`] = escapeHtml(text.replace(/^[A-Ea-e][.)]\s+/, ""));
      });
      row.Kunci_Jawaban = String(kunci).toUpperCase().replace(/[^A-E,]/g, "");
    } else if (req.type === "TRUE_FALSE") {
      row.Kunci_Jawaban = String(kunci).toUpperCase() === "SALAH" ? "SALAH" : "BENAR";
    }

    const problem = validateExcelQuestion(row, parseExcelQuestion(row));
    if (problem) skipped.push(`Soal ${index + 1}: ${problem}`);
    else rows.push(row);
  });

  if (rows.length === 0) throw new Error("Semua soal dari AI tidak valid. Coba lagi.");
  return { rows, skipped };
};

export type AiConfig = { apiKey: string; baseUrl: string; model: string };

/** Pengaturan penyedia AI (kompatibel OpenAI). Kosong bila API key belum diisi. */
export const getAiConfig = (env: NodeJS.ProcessEnv = process.env): AiConfig | null => {
  const apiKey = env.AI_API_KEY?.trim();
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: (env.AI_BASE_URL?.trim() || "https://generativelanguage.googleapis.com/v1beta/openai").replace(/\/$/, ""),
    model: env.AI_MODEL?.trim() || "gemini-flash-latest",
  };
};

export class AiRequestError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

const AI_TIMEOUT_MS = 50_000;

/** Panggil penyedia AI (OpenAI-compatible: Gemini, Groq, OpenRouter, dst). */
const RETRYABLE_STATUS = new Set([500, 502, 503, 504]);
const AI_RETRY_DELAYS_MS = [2000, 5000, 10000];

export const callAi = async (
  config: AiConfig,
  prompt: { system: string; user: string },
  fetchImpl: typeof fetch = fetch,
): Promise<string> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const request = () =>
      fetchImpl(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.4,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: prompt.system },
            { role: "user", content: prompt.user },
          ],
        }),
        signal: controller.signal,
      });

    // API gratis sering "overloaded" (503) sesaat: coba ulang otomatis.
    let res = await request();
    for (let i = 0; i < AI_RETRY_DELAYS_MS.length && RETRYABLE_STATUS.has(res.status); i++) {
      await new Promise((r) => setTimeout(r, AI_RETRY_DELAYS_MS[i]));
      res = await request();
    }

    if (res.status === 429) {
      throw new AiRequestError("Batas pemakaian AI gratis sedang penuh. Coba lagi beberapa menit lagi.", true);
    }
    if (res.status === 401 || res.status === 403) {
      throw new AiRequestError("API key AI tidak valid. Hubungi admin.");
    }
    if (res.status === 503) {
      throw new AiRequestError("Server AI sedang sibuk (overloaded). Tunggu semenit lalu coba lagi.", true);
    }
    if (!res.ok) {
      // Alasan dari penyedia (mis. "model not found") membantu admin membetulkan env.
      const host = new URL(config.baseUrl).host;
      let reason = "";
      try {
        const err = (await res.json()) as { error?: { message?: string } | string };
        reason = typeof err.error === "string" ? err.error : (err.error?.message ?? "");
      } catch {
        // abaikan: body bukan JSON
      }
      console.error("AI error", res.status, host, config.model, reason);
      const detail = res.status === 404 || res.status === 400 ? ` [${host}, model ${config.model}${reason ? `: ${reason.slice(0, 120)}` : ""}]` : "";
      throw new AiRequestError(`Layanan AI gagal (kode ${res.status})${detail}. Coba lagi.`, true);
    }

    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new AiRequestError("Balasan AI kosong. Coba lagi.", true);
    return content;
  } catch (error) {
    if (error instanceof AiRequestError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new AiRequestError("AI terlalu lama menjawab. Kurangi jumlah soal lalu coba lagi.", true);
    }
    throw new AiRequestError("Tidak bisa menghubungi layanan AI. Periksa koneksi lalu coba lagi.", true);
  } finally {
    clearTimeout(timer);
  }
};
