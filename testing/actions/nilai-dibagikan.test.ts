import { beforeEach, describe, expect, test, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { setNilaiDibagikan } from "@/actions/penilaian";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    exam: { findUnique: vi.fn(), update: vi.fn() },
    question: { findMany: vi.fn() },
    attempt: { findMany: vi.fn(), count: vi.fn() },
    subjectAssignment: { findFirst: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const asGuru = () =>
  vi.mocked(auth).mockResolvedValue({ user: { id: "g1", role: "GURU" } } as never);

describe("setNilaiDibagikan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    asGuru();
    vi.mocked(prisma.exam.findUnique).mockResolvedValue({
      id: "e1",
      title: "PAS",
      subjectId: "s1",
      endTime: new Date(Date.now() - 60_000),
    } as never);
    vi.mocked(prisma.attempt.count).mockResolvedValue(0);
    vi.mocked(prisma.subjectAssignment.findFirst).mockResolvedValue({ id: "a1" } as never);
    vi.mocked(prisma.question.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.attempt.findMany).mockResolvedValue([] as never);
  });

  test("siswa atau tamu ditolak", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect((await setNilaiDibagikan("e1", true)).success).toBe(false);
    expect(prisma.exam.update).not.toHaveBeenCalled();
  });

  test("guru yang bukan pengampu mapel ditolak", async () => {
    vi.mocked(prisma.subjectAssignment.findFirst).mockResolvedValue(null as never);
    expect((await setNilaiDibagikan("e1", true)).success).toBe(false);
    expect(prisma.exam.update).not.toHaveBeenCalled();
  });

  test("membagikan menyimpan waktu pembagian", async () => {
    const res = await setNilaiDibagikan("e1", true);
    expect(res.success).toBe(true);
    const data = vi.mocked(prisma.exam.update).mock.calls[0][0].data as {
      resultsReleasedAt: Date;
    };
    expect(data.resultsReleasedAt).toBeInstanceOf(Date);
  });

  test("menarik kembali mengosongkan waktu pembagian", async () => {
    await setNilaiDibagikan("e1", false);
    expect(vi.mocked(prisma.exam.update).mock.calls[0][0].data).toEqual({
      resultsReleasedAt: null,
    });
  });

  test("esai belum dinilai butuh konfirmasi, lalu bisa dipaksa", async () => {
    vi.mocked(prisma.question.findMany).mockResolvedValue([{ id: "q1" }] as never);
    vi.mocked(prisma.attempt.findMany).mockResolvedValue([{ essayScores: {} }] as never);

    const first = await setNilaiDibagikan("e1", true);
    expect(first).toMatchObject({ success: false, needsConfirm: true });
    expect(prisma.exam.update).not.toHaveBeenCalled();

    const forced = await setNilaiDibagikan("e1", true, true);
    expect(forced.success).toBe(true);
    expect(prisma.exam.update).toHaveBeenCalledTimes(1);
  });

  test("ditolak saat ujian belum berakhir atau masih ada yang mengerjakan", async () => {
    vi.mocked(prisma.exam.findUnique).mockResolvedValue({
      id: "e1",
      title: "PAS",
      subjectId: "s1",
      endTime: new Date(Date.now() + 3_600_000),
    } as never);
    expect((await setNilaiDibagikan("e1", true, true)).success).toBe(false);

    vi.mocked(prisma.exam.findUnique).mockResolvedValue({
      id: "e1",
      title: "PAS",
      subjectId: "s1",
      endTime: new Date(Date.now() - 60_000),
    } as never);
    vi.mocked(prisma.attempt.count).mockResolvedValue(2);
    const res = await setNilaiDibagikan("e1", true, true);
    expect(res.success).toBe(false);
    expect(prisma.exam.update).not.toHaveBeenCalled();
  });
});
