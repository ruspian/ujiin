import { describe, test, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import bcryptjs from "bcryptjs";
import {
  loginSiswaAction,
  loginSiswaQrAction,
  logoutSiswaAction,
} from "@/actions/auth-siswa";
import { makeQrLoginPayload } from "@/lib/qr-login";
import { isRateLimited, recordFailure, resetRateLimit } from "@/lib/rate-limit";
import { STUDENT_COOKIE, verifyStudentSession } from "@/lib/student-session";
import { Student } from "@prisma/client";
import { startStudentSession } from "@/lib/student-login-session";
import { signStudentSession } from "@/lib/student-session";

const sandiUji = (n: string) => `uji-sandi-${n}`; // data palsu khusus tes

// MOCKING SEMUA DEPENDENSI EKSTERNAL

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/student-login-session", () => ({
  startStudentSession: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
  headers: vi.fn(async () => ({
    get: (name: string) => (name === "x-forwarded-for" ? "10.0.0.7" : null),
  })),
}));

vi.mock("bcryptjs", () => {
  const mockCompare = vi.fn();
  return {
    compare: mockCompare,
    default: { compare: mockCompare },
  };
});

vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  isRateLimited: vi.fn(),
  recordFailure: vi.fn(),
  resetRateLimit: vi.fn(),
}));

const GENERIC = "NISN atau Password salah!";

describe("Pengujian Server Action - Autentikasi Siswa", () => {
  const mockCookieSet = vi.fn();
  const mockCookieDelete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isRateLimited).mockResolvedValue(false);
    vi.mocked(startStudentSession).mockImplementation(async (id: string) => ({
      ok: true,
      token: await signStudentSession(id, Date.now(), "sesi-uji-0001"),
    }));
    vi.mocked(cookies).mockImplementation(() => {
      return {
        set: mockCookieSet,
        get: vi.fn(),
        delete: mockCookieDelete,
      } as unknown as ReturnType<typeof cookies>;
    });
  });

  const createMockStudent = (overrides: Partial<Student> = {}): Student => ({
    id: "std-123",
    nisn: "0012345678",
    name: "Budi Santoso",
    cardPrintedAt: null,
    password: sandiUji("hash"),
    classId: "class-rpl",
    religionId: null,
    session: null,
    room: null,
    sessionId: null,
    sessionSeenAt: null,
    qrToken: null,
    status: "ACTIVE",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  describe("loginSiswaAction", () => {
    test("NISN tidak terdaftar: pesan generik, tetap menjalankan bcrypt (anti timing), dan dicatat sebagai gagal", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(null);
      vi.mocked(bcryptjs.compare).mockResolvedValue(false as never);

      const hasil = await loginSiswaAction("9999999999", "apasaja");

      expect(hasil).toEqual({ success: false, message: GENERIC });
      expect(bcryptjs.compare).toHaveBeenCalledTimes(1);
      expect(recordFailure).toHaveBeenCalled();
      expect(mockCookieSet).not.toHaveBeenCalled();
    });

    test("Password salah: pesan sama dengan NISN tidak terdaftar (tidak membocorkan NISN valid)", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(createMockStudent());
      vi.mocked(bcryptjs.compare).mockResolvedValue(false as never);

      const hasil = await loginSiswaAction("0012345678", sandiUji("salah"));

      expect(hasil).toEqual({ success: false, message: GENERIC });
      expect(mockCookieSet).not.toHaveBeenCalled();
    });

    test("Akun belum punya sandi, diminta menghubungi admin", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(
        createMockStudent({ password: null }),
      );
      vi.mocked(bcryptjs.compare).mockResolvedValue(false as never);

      const hasil = await loginSiswaAction("0012345678", "x");

      expect(hasil.success).toBe(false);
      expect(hasil.message).toBe("Akun belum aktif. Hubungi Admin!");
    });

    test("Password benar tapi akun tidak ACTIVE (lulus/nonaktif): ditolak tanpa cookie", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(
        createMockStudent({ status: "GRADUATED" as Student["status"] }),
      );
      vi.mocked(bcryptjs.compare).mockResolvedValue(true as never);

      const hasil = await loginSiswaAction("0012345678", "benar");

      expect(hasil.success).toBe(false);
      expect(mockCookieSet).not.toHaveBeenCalled();
    });

    test("Terlalu banyak percobaan gagal: ditolak sebelum menyentuh database", async () => {
      vi.mocked(isRateLimited).mockResolvedValue(true);

      const hasil = await loginSiswaAction("0012345678", "tebak");

      expect(hasil.success).toBe(false);
      expect(hasil.message).toContain("Terlalu banyak percobaan");
      expect(prisma.student.findUnique).not.toHaveBeenCalled();
    });

    test("Input tidak wajar (bukan string / terlalu panjang) ditolak", async () => {
      const a = await loginSiswaAction("0012345678", "x".repeat(500));
      const b = await loginSiswaAction("1".repeat(80), "x");
      const c = await loginSiswaAction(undefined as unknown as string, "x");
      for (const r of [a, b, c]) expect(r).toEqual({ success: false, message: GENERIC });
      expect(prisma.student.findUnique).not.toHaveBeenCalled();
    });

    test("Sukses: cookie httpOnly berisi token BERTANDA TANGAN (bukan ID mentah) dan rate limit di-reset", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(createMockStudent());
      vi.mocked(bcryptjs.compare).mockResolvedValue(true as never);

      const hasil = await loginSiswaAction("0012345678", "benar");

      expect(hasil.success).toBe(true);
      expect(resetRateLimit).toHaveBeenCalled();

      const [name, value, options] = mockCookieSet.mock.calls[0];
      expect(name).toBe(STUDENT_COOKIE);
      expect(value).not.toBe("std-123"); // bukan ID mentah
      expect(await verifyStudentSession(value)).toBe("std-123");
      expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    });

    test("Login ganda: sesi lain masih aktif -> ditolak, cookie tidak dibuat", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(createMockStudent());
      vi.mocked(bcryptjs.compare).mockResolvedValue(true as never);
      vi.mocked(startStudentSession).mockResolvedValue({
        ok: false,
        message: "Akun ini sedang dipakai di perangkat lain.",
      });

      const hasil = await loginSiswaAction("0012345678", "benar");

      expect(hasil.success).toBe(false);
      expect(hasil.message).toContain("perangkat lain");
      expect(mockCookieSet).not.toHaveBeenCalled();
    });
  });

  describe("loginSiswaQrAction", () => {
    const payload = makeQrLoginPayload("tokenQrUji1234567890abcd");

    test("QR sah + siswa aktif -> cookie sesi dibuat", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue({
        id: "std-123",
        status: "ACTIVE",
      } as never);
      const r = await loginSiswaQrAction(payload);
      expect(r.success).toBe(true);
      expect(prisma.student.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { qrToken: "tokenQrUji1234567890abcd" } }),
      );
      expect(mockCookieSet).toHaveBeenCalled();
    });

    test("QR palsu/format salah ditolak tanpa query database", async () => {
      const r = await loginSiswaQrAction("https://contoh.com");
      expect(r.success).toBe(false);
      expect(prisma.student.findUnique).not.toHaveBeenCalled();
    });

    test("token tidak ditemukan (kartu sudah diganti) -> gagal & dicatat", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue(null);
      const r = await loginSiswaQrAction(payload);
      expect(r.success).toBe(false);
      expect(recordFailure).toHaveBeenCalled();
      expect(mockCookieSet).not.toHaveBeenCalled();
    });

    test("siswa nonaktif ditolak", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue({
        id: "std-123",
        status: "GRADUATED",
      } as never);
      const r = await loginSiswaQrAction(payload);
      expect(r.success).toBe(false);
      expect(mockCookieSet).not.toHaveBeenCalled();
    });

    test("login ganda -> ditolak", async () => {
      vi.mocked(prisma.student.findUnique).mockResolvedValue({
        id: "std-123",
        status: "ACTIVE",
      } as never);
      vi.mocked(startStudentSession).mockResolvedValue({
        ok: false,
        message: "Akun ini sedang dipakai di perangkat lain.",
      });
      const r = await loginSiswaQrAction(payload);
      expect(r.success).toBe(false);
      expect(mockCookieSet).not.toHaveBeenCalled();
    });

    test("IP kena rate limit -> ditolak", async () => {
      vi.mocked(isRateLimited).mockResolvedValue(true);
      const r = await loginSiswaQrAction(payload);
      expect(r.success).toBe(false);
      expect(prisma.student.findUnique).not.toHaveBeenCalled();
    });
  });

  describe("logoutSiswaAction", () => {
    test("Harus menghapus cookie sesi siswa", async () => {
      const hasil = await logoutSiswaAction();

      expect(hasil.success).toBe(true);
      expect(mockCookieDelete).toHaveBeenCalledWith(STUDENT_COOKIE);
    });
  });
});
