import { HEARTBEAT_INTERVAL_MS } from "@/lib/exam-config";

/** Irama komunikasi siswa <-> server selama ujian (milidetik). */
export type ExamTiming = {
  /** Jarak antar heartbeat. */
  heartbeatMs: number;
  /** Jeda sebelum jawaban pilihan dikirim (ganti jawaban beruntun digabung). */
  saveDebounceMs: number;
  /** Tanpa kontak sukses selama ini, siswa melihat "jaringan tidak stabil". */
  staleContactMs: number;
  /** Tanpa heartbeat selama ini, pengawas melihat siswa "terputus". */
  offlineAfterMs: number;
};

const DEFAULT_SAVE_DEBOUNCE_MS = 2_000;
const MIN_HEARTBEAT_MS = 10_000;
/** Heartbeat juga menandai sesi siswa "masih dipakai" (SESSION_ALIVE_MS = 3 menit): jangan melebihi 90 dtk. */
const MAX_HEARTBEAT_MS = 90_000;
/** Batas toleransi = 2,5 x heartbeat (60 dtk -> 150 dtk). */
const TOLERANCE_FACTOR = 2.5;

const parseMs = (raw: string | undefined, fallback: number, min: number, max: number): number => {
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) return fallback;
  return value;
};

/**
 * Baca pengaturan dari environment. Nilai kosong/salah/di luar batas diabaikan dan
 * dipakai nilai bawaan, jadi salah isi tidak membuat ujian error.
 */
export const parseExamTiming = (
  env: Record<string, string | undefined>,
): ExamTiming => {
  const heartbeatMs = parseMs(env.HEARTBEAT_MS, HEARTBEAT_INTERVAL_MS, MIN_HEARTBEAT_MS, MAX_HEARTBEAT_MS);
  const saveDebounceMs = parseMs(env.SAVE_DEBOUNCE_MS, DEFAULT_SAVE_DEBOUNCE_MS, 200, 10_000);
  const tolerance = Math.round(heartbeatMs * TOLERANCE_FACTOR);
  return {
    heartbeatMs,
    saveDebounceMs,
    staleContactMs: tolerance,
    offlineAfterMs: tolerance,
  };
};

/** Hanya dipanggil di server (page/route); browser menerimanya lewat props. */
export const getExamTiming = (): ExamTiming => parseExamTiming(process.env);

export const DEFAULT_EXAM_TIMING: ExamTiming = parseExamTiming({});
