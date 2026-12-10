import { NextResponse, type NextRequest } from "next/server";
import {
  getStudentIdFromSession,
  isStudentSessionCurrent,
} from "@/lib/getStudentAuth";
import {
  autoSaveJawaban,
  catatPelanggaran,
  cekStatusAttempt,
  heartbeatUjian,
  submitUjianSiswa,
} from "@/actions/ruang-ujian";
import { z } from "zod";

/**
 * Jalur komunikasi ruang ujian (simpan jawaban, heartbeat, pelanggaran, submit).
 *
 * Kenapa bukan Server Action? Next.js mengantre Server Action dan
 * menjalankannya SATU PER SATU di client. Di jaringan jelek, satu autosave yang
 * menggantung memblokir heartbeat, pencatatan pelanggaran, dan submit di
 * belakangnya. Dengan fetch biasa, tiap request punya batas waktu sendiri dan
 * bisa dibatalkan, jadi satu request macet tidak melumpuhkan yang lain.
 *
 * Logika bisnis tetap satu sumber: actions/ruang-ujian.ts.
 */

const MAX_BODY_BYTES = 450_000;
const NO_STORE = { "Cache-Control": "no-store" };

const answerValue = z.union([
  z.string(),
  z.array(z.string()),
  z.record(z.string(), z.string()),
]);
const answers = z.record(z.string(), answerValue);
const attemptId = z.string().min(1);

const bodySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("save"),
    attemptId,
    answers,
    seq: z.number().optional(),
  }),
  z.object({ type: z.literal("heartbeat"), attemptId }),
  z.object({ type: z.literal("status"), attemptId }),
  z.object({ type: z.literal("submit"), attemptId, answers }),
  z.object({
    type: z.literal("violation"),
    attemptId,
    jenis: z.string(),
    sumber: z.enum(["web", "android"]).optional(),
    occurredAt: z.string().optional(),
  }),
]);

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  // Tolak permintaan lintas-situs (CSRF): origin, bila ada, harus host kita.
  const origin = request.headers.get("origin");
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      return json({ success: false, message: "Permintaan ditolak." }, 403);
    }
    if (originHost !== request.headers.get("host")) {
      return json({ success: false, message: "Permintaan ditolak." }, 403);
    }
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY_BYTES) {
    return json({ success: false, message: "Data terlalu besar." }, 413);
  }

  if (!(await getStudentIdFromSession())) {
    return json(
      { success: false, unauthorized: true, message: "Sesi login berakhir." },
      401,
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return json({ success: false, message: "Permintaan tidak valid." }, 400);
  }

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    const unknownType =
      typeof raw === "object" &&
      raw !== null &&
      "type" in raw &&
      typeof raw.type === "string" &&
      !bodySchema.options.some((o) => o.shape.type.value === raw.type);
    return unknownType
      ? json({ success: false, message: "Permintaan tidak dikenal." }, 400)
      : json({ success: false, message: "Permintaan tidak valid." }, 400);
  }
  const body = parsed.data;

  // Perangkat lama yang sudah digantikan login di perangkat lain tidak boleh
  // lagi menyimpan/mengumpulkan jawaban (sebelumnya hanya heartbeat yang dicek).
  if (
    (body.type === "save" || body.type === "submit") &&
    !(await isStudentSessionCurrent())
  ) {
    return json(
      { success: false, unauthorized: true, message: "Akun dipakai di perangkat lain." },
      401,
    );
  }

  switch (body.type) {
    case "save":
      return json(
        await autoSaveJawaban(body.attemptId, body.answers, body.seq),
      );
    case "heartbeat":
      // login di perangkat lain menggantikan sesi ini -> perangkat ini keluar
      if (!(await isStudentSessionCurrent())) {
        return json(
          {
            success: false,
            unauthorized: true,
            message: "Akun dipakai di perangkat lain.",
          },
          401,
        );
      }
      return json(await heartbeatUjian(body.attemptId));
    case "status":
      return json(await cekStatusAttempt(body.attemptId));
    case "submit":
      return json(await submitUjianSiswa(body.attemptId, body.answers));
    case "violation":
      return json(
        await catatPelanggaran(
          body.attemptId,
          body.jenis,
          body.sumber ?? "web",
          body.occurredAt,
        ),
      );
  }
}
