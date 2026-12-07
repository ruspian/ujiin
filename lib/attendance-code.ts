import { randomBytes } from "node:crypto";

/** Awalan isi QR absen, supaya QR lain (mis. kartu login) tidak dianggap kode absen. */
export const QR_ABSEN_PREFIX = "UJIINABSEN1:";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa I, O, 0, 1
const CODE_LENGTH = 6;
const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

export function generateAttendanceCode(): string {
  const bytes = randomBytes(CODE_LENGTH);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const makeAttendanceQrPayload = (code: string): string =>
  `${QR_ABSEN_PREFIX}${code}`;

/** Isi QR atau kode ketikan -> kode absen sah, selain itu null. */
export function parseAttendanceInput(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let text = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (text.startsWith(QR_ABSEN_PREFIX)) text = text.slice(QR_ABSEN_PREFIX.length);
  return CODE_PATTERN.test(text) ? text : null;
}

const MAX_SIGNATURE_BYTES = 300 * 1024;
const MIN_SIGNATURE_BYTES = 400;
const PNG_PREFIX = "data:image/png;base64,";
const PNG_MAGIC = "iVBORw0KGgo";

/** Tanda tangan harus PNG data URL yang wajar ukurannya (bukan kosong / bukan file raksasa). */
export function isValidSignature(value: unknown): value is string {
  if (typeof value !== "string" || !value.startsWith(PNG_PREFIX)) return false;
  const base64 = value.slice(PNG_PREFIX.length);
  if (!base64.startsWith(PNG_MAGIC) || !/^[A-Za-z0-9+/=]+$/.test(base64)) return false;
  const bytes = Math.floor((base64.length * 3) / 4);
  return bytes >= MIN_SIGNATURE_BYTES && bytes <= MAX_SIGNATURE_BYTES;
}
