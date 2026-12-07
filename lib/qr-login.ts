import { randomBytes } from "node:crypto";

/** Awalan isi QR agar QR lain (bukan kartu Ujiin) langsung ditolak. */
export const QR_LOGIN_PREFIX = "UJIIN1:";
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,64}$/;

export const generateQrToken = (): string => randomBytes(18).toString("base64url");

export const makeQrLoginPayload = (token: string): string =>
  `${QR_LOGIN_PREFIX}${token}`;

/** Isi QR -> token, atau null bila bukan QR login Ujiin yang valid. */
export function parseQrLoginPayload(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw.trim();
  if (!text.startsWith(QR_LOGIN_PREFIX)) return null;
  const token = text.slice(QR_LOGIN_PREFIX.length);
  return TOKEN_PATTERN.test(token) ? token : null;
}
