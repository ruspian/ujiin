import { describe, test, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { hapusHasilUjian } from "@/actions/exam";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    exam: { findUnique: vi.fn() },
    attempt: { deleteMany: vi.fn(), count: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe("hapusHasilUjian", () => {
  beforeEach(() => vi.clearAllMocks());

  test("ditolak untuk non-admin", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { role: "GURU" } } as never);
    const res = await hapusHasilUjian("e1");
    expect(res.success).toBe(false);
    expect(prisma.attempt.deleteMany).not.toHaveBeenCalled();
  });

  test("jadwal tidak ada", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { role: "ADMIN" } } as never);
    vi.mocked(prisma.exam.findUnique).mockResolvedValue(null as never);
    const res = await hapusHasilUjian("e1");
    expect(res.success).toBe(false);
    expect(prisma.attempt.deleteMany).not.toHaveBeenCalled();
  });

  test("admin menghapus semua attempt milik jadwal itu saja", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { role: "ADMIN" } } as never);
    vi.mocked(prisma.exam.findUnique).mockResolvedValue({
      id: "e1",
      title: "PKn",
      endTime: new Date(Date.now() - 60_000),
    } as never);
    vi.mocked(prisma.attempt.count).mockResolvedValue(0);
    vi.mocked(prisma.attempt.deleteMany).mockResolvedValue({ count: 3 } as never);
    const res = await hapusHasilUjian("e1");
    expect(res.success).toBe(true);
    expect(res.message).toContain("3 hasil");
    expect(prisma.attempt.deleteMany).toHaveBeenCalledWith({
      where: { examId: "e1" },
    });
  });

  test("ditolak saat masih ada siswa mengerjakan dan jadwal belum berakhir", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { role: "ADMIN" } } as never);
    vi.mocked(prisma.exam.findUnique).mockResolvedValue({
      id: "e1",
      title: "PKn",
      endTime: new Date(Date.now() + 60 * 60_000),
    } as never);
    vi.mocked(prisma.attempt.count).mockResolvedValue(4);
    const res = await hapusHasilUjian("e1");
    expect(res.success).toBe(false);
    expect(res.message).toContain("4 siswa");
    expect(prisma.attempt.deleteMany).not.toHaveBeenCalled();
  });
});
