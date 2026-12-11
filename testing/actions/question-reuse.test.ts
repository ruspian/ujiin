import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ambilDariJenisLain, getSoalSumber } from "@/actions/question-reuse";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    subjectAssignment: { count: vi.fn(), findFirst: vi.fn() },
    question: { findMany: vi.fn(), createMany: vi.fn((a) => ({ q: a })) },
    questionToClass: { createMany: vi.fn((a) => ({ c: a })) },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

describe("question-reuse", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: "g1", role: "GURU" } } as never);
    vi.mocked(prisma.subjectAssignment.count).mockResolvedValue(2 as never);
    vi.mocked(prisma.subjectAssignment.findFirst).mockResolvedValue({ id: "a" } as never);
    vi.mocked(prisma.$transaction).mockResolvedValue([] as never);
  });

  describe("getSoalSumber", () => {
    it("hanya guru", async () => {
      vi.mocked(auth).mockResolvedValue({ user: { id: "a", role: "ADMIN" } } as never);
      expect((await getSoalSumber("m1", "t0")).success).toBe(false);
    });

    it("ditolak bila bukan mapel guru", async () => {
      vi.mocked(prisma.subjectAssignment.findFirst).mockResolvedValue(null as never);
      expect((await getSoalSumber("m1", "t0")).success).toBe(false);
      expect(prisma.question.findMany).not.toHaveBeenCalled();
    });

    it("hanya soal milik guru itu pada jenis ujian sumber", async () => {
      vi.mocked(prisma.question.findMany).mockResolvedValue([
        { id: "q1", text: "T", type: "ESSAY", score: 5, classes: [{ class: { name: "X-A" } }] },
      ] as never);
      const r = await getSoalSumber("m1", "t0");
      expect(r.data).toEqual([{ id: "q1", text: "T", type: "ESSAY", score: 5, classNames: ["X-A"] }]);
      expect(vi.mocked(prisma.question.findMany).mock.calls[0][0]?.where).toEqual({
        subjectId: "m1",
        examTypeId: "t0",
        authorId: "g1",
      });
    });
  });

  describe("ambilDariJenisLain", () => {
    it("menolak daftar kosong", async () => {
      expect((await ambilDariJenisLain([], "m1", "t1", "k1")).success).toBe(false);
    });

    it("ditolak bila tidak mengampu semua kelas tujuan", async () => {
      vi.mocked(prisma.subjectAssignment.count).mockResolvedValue(1 as never);
      const r = await ambilDariJenisLain(["q1"], "m1", "t1", "k1,k2");
      expect(r.success).toBe(false);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it("menyalin soal milik guru ke paket tujuan, soal asli tidak disentuh", async () => {
      vi.mocked(prisma.question.findMany).mockResolvedValue([
        { type: "ESSAY", text: "T", score: 10, options: [], correctAnswer: "J" },
      ] as never);
      const r = await ambilDariJenisLain(["q1"], "m1", "t1", "k1,k2");
      expect(r.success).toBe(true);
      expect(vi.mocked(prisma.question.findMany).mock.calls[0][0]?.where).toMatchObject({
        authorId: "g1",
        subjectId: "m1",
        examTypeId: { not: "t1" },
      });
      const q = vi.mocked(prisma.question.createMany).mock.calls[0][0] as { data: { id: string }[] };
      expect(q.data[0]).toMatchObject({
        authorId: "g1",
        examTypeId: "t1",
        subjectId: "m1",
        text: "T",
      });
      const c = vi.mocked(prisma.questionToClass.createMany).mock.calls[0][0] as { data: unknown[] };
      expect(c.data).toEqual([
        { questionId: q.data[0].id, classId: "k1" },
        { questionId: q.data[0].id, classId: "k2" },
      ]);
    });

    it("gagal bila soal sumber tidak ketemu (bukan milik guru / jenis sama)", async () => {
      vi.mocked(prisma.question.findMany).mockResolvedValue([] as never);
      expect((await ambilDariJenisLain(["x"], "m1", "t1", "k1")).success).toBe(false);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });
});
