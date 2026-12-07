import { describe, test, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  MULTI_LOGIN_MESSAGE,
  SESSION_ALIVE_MS,
  isCurrentSession,
  startStudentSession,
} from "@/lib/student-login-session";
import {
  readStudentSession,
  signStudentSession,
  verifyStudentSession,
} from "@/lib/student-session";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    attempt: { update: vi.fn() },
  },
}));

const ago = (ms: number) => new Date(Date.now() - ms);

describe("startStudentSession (anti login ganda)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.student.updateMany).mockResolvedValue({ count: 1 } as never);
  });

  test("tanpa sesi sebelumnya -> berhasil, token memuat sesiId", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      sessionId: null,
      sessionSeenAt: null,
      attempts: [],
    } as never);
    const r = await startStudentSession("std-1");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const info = await readStudentSession(r.token);
    expect(info?.studentId).toBe("std-1");
    expect(info?.sid).toBeTruthy();
  });

  test("sesi lain masih aktif -> ditolak dan dicatat di ujian yang berjalan", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      sessionId: "lama",
      sessionSeenAt: ago(10_000),
      attempts: [{ id: "a1", lastSeenAt: ago(5_000), violationLogs: [] }],
    } as never);
    const r = await startStudentSession("std-1");
    expect(r).toEqual({ ok: false, message: MULTI_LOGIN_MESSAGE });
    expect(prisma.student.updateMany).not.toHaveBeenCalled();
    const call = vi.mocked(prisma.attempt.update).mock.calls[0][0];
    expect(JSON.stringify(call.data)).toContain("login ganda");
  });

  test("catatan login ganda yang sama dalam 1 menit tidak digandakan", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      sessionId: "lama",
      sessionSeenAt: ago(1_000),
      attempts: [
        {
          id: "a1",
          lastSeenAt: ago(1_000),
          violationLogs: [
            {
              waktu: ago(5_000).toISOString(),
              jenis: "Percobaan login ganda ditolak (akun dipakai di perangkat lain)",
            },
          ],
        },
      ],
    } as never);
    await startStudentSession("std-1");
    expect(prisma.attempt.update).not.toHaveBeenCalled();
  });

  test("sesi lama sudah basi (tanpa aktivitas) -> login baru menggantikan", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      sessionId: "lama",
      sessionSeenAt: ago(SESSION_ALIVE_MS + 60_000),
      attempts: [{ id: "a1", lastSeenAt: ago(SESSION_ALIVE_MS + 60_000), violationLogs: [] }],
    } as never);
    const r = await startStudentSession("std-1");
    expect(r.ok).toBe(true);
    expect(vi.mocked(prisma.student.updateMany).mock.calls[0][0].where).toMatchObject({
      id: "std-1",
      sessionId: "lama",
    });
  });

  test("heartbeat ujian dihitung sebagai aktivitas walau sessionSeenAt lama", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      sessionId: "lama",
      sessionSeenAt: ago(SESSION_ALIVE_MS + 600_000),
      attempts: [{ id: "a1", lastSeenAt: ago(8_000), violationLogs: [] }],
    } as never);
    expect((await startStudentSession("std-1")).ok).toBe(false);
  });

  test("klaim kalah balapan (login bersamaan) -> ditolak", async () => {
    vi.mocked(prisma.student.findUnique).mockResolvedValue({
      sessionId: null,
      sessionSeenAt: null,
      attempts: [],
    } as never);
    vi.mocked(prisma.student.updateMany).mockResolvedValue({ count: 0 } as never);
    expect((await startStudentSession("std-1")).ok).toBe(false);
  });
});

describe("token sesi & isCurrentSession", () => {
  test("token 4 bagian sah; ubah sesiId = tanda tangan batal", async () => {
    const token = await signStudentSession("std-1", Date.now(), "abcdefgh-1");
    expect(await verifyStudentSession(token)).toBe("std-1");
    const parts = token.split(".");
    parts[2] = "hacker-9999";
    expect(await readStudentSession(parts.join("."))).toBeNull();
  });

  test("token lama (3 bagian) tetap terbaca dengan sid null", async () => {
    const token = await signStudentSession("std-1");
    expect(await readStudentSession(token)).toEqual({ studentId: "std-1", sid: null });
  });

  test("isCurrentSession", () => {
    expect(isCurrentSession(null, null)).toBe(true);
    expect(isCurrentSession(null, "x")).toBe(true);
    expect(isCurrentSession("x", "x")).toBe(true);
    expect(isCurrentSession("x", "y")).toBe(false);
    expect(isCurrentSession("x", null)).toBe(false);
  });
});
