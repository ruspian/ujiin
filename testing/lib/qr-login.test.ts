import { describe, test, expect } from "vitest";
import {
  QR_LOGIN_PREFIX,
  generateQrToken,
  makeQrLoginPayload,
  parseQrLoginPayload,
} from "@/lib/qr-login";

describe("qr-login", () => {
  test("token acak, cukup panjang, unik", () => {
    const a = generateQrToken();
    const b = generateQrToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(a).not.toBe(b);
  });

  test("payload bolak-balik", () => {
    const t = generateQrToken();
    expect(parseQrLoginPayload(makeQrLoginPayload(t))).toBe(t);
    expect(parseQrLoginPayload(`  ${makeQrLoginPayload(t)}\n`)).toBe(t);
  });

  test("QR lain / rusak ditolak", () => {
    for (const bad of [
      "",
      "https://contoh.com",
      "UJIIN1:",
      "UJIIN1:pendek",
      `${QR_LOGIN_PREFIX}${"a".repeat(80)}`,
      "UJIIN1:abc def ghi jkl mno pqr stu",
      null,
      undefined,
      123,
    ]) {
      expect(parseQrLoginPayload(bad)).toBeNull();
    }
  });
});
