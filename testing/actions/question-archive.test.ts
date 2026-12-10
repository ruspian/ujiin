import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { arsipkanPaket, ambilDariArsip } from "@/actions/question-archive";

const tx = {
  question: { create: vi.fn() },
  questionToClass: { createMany: vi.fn() },
};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    subjectAssignment: { count: vi.fn() },
    question: { updateMany: vi.fn(), findMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const form = (o: Record<string, string>) => {
  const f = new FormData();
  Object.entries(o).forEach(([k, v]) => f.set(k, v));
  return f;
};
const paket = { subjectId: "m1", typeId: "t1", classIds: "k1,k2" };

describe("question-archive", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: "g1", role: "GURU" } } as never);
    vi.mocked(prisma.subjectAssignment.count).mockResolvedValue(2 as never);
    vi.mocked(prisma.$transaction).mockImplementation((async (fn: (t: typeof tx) => unknown) => fn(tx)) as never);
    tx.question.create.mockResolvedValue({ id: "baru" });
  });

  describe("arsipkanPaket", () => {
    it("hanya guru", async () => {
      vi.mocked(auth).mockResolvedValue({ user: { id: "a", role: "ADMIN" } } as never);
      expect((await arsipkanPaket(form(paket))).success).toBe(false);
      expect(prisma.question.updateMany).not.toHaveBeenCalled();
    });

    it("ditolak bila tidak mengampu semua kelas paket", async () => {
      vi.mocked(prisma.subjectAssignment.count).mockResolvedValue(1 as never);
      const r = await arsipkanPaket(form(paket));
      expect(r.success).toBe(false);
      expect(prisma.question.updateMany).not.toHaveBeenCalled();
    });

    it("hanya mengarsipkan soal aktif milik guru itu", async () => {
      vi.mocked(prisma.question.updateMany).mockResolvedValue({ count: 5 } as never);
      const r = await arsipkanPaket(form(paket));
      expect(r).toEqual({ success: true, message: "5 soal dipindahkan ke arsip." });
      const arg = vi.mocked(prisma.question.updateMany).mock.calls[0][0];
      expect(arg.where).toMatchObject({ authorId: "g1", archivedAt: null, subjectId: "m1", examTypeId: "t1" });
      expect(arg.data.archivedAt).toBeInstanceOf(Date);
    });

    it("pesan jelas bila tidak ada soal aktif", async () => {
      vi.mocked(prisma.question.updateMany).mockResolvedValue({ count: 0 } as never);
      expect((await arsipkanPaket(form(paket))).success).toBe(false);
    });
  });

  describe("ambilDariArsip", () => {
    it("menolak daftar kosong", async () => {
      expect((await ambilDariArsip([], "m1", "t1", "k1")).success).toBe(false);
    });

    it("menyalin soal arsip jadi soal baru milik guru, tanpa mengubah arsip", async () => {
      vi.mocked(prisma.question.findMany).mockResolvedValue([
        { type: "ESSAY", text: "T", score: 10, options: [], correctAnswer: "J" },
      ] as never);
      const r = await ambilDariArsip(["q1"], "m1", "t1", "k1,k2");
      expect(r.success).toBe(true);
      expect(vi.mocked(prisma.question.findMany).mock.calls[0][0]?.where).toMatchObject({
        archivedAt: { not: null },
        subjectId: "m1",
      });
      expect(tx.question.create.mock.calls[0][0].data).toMatchObject({ authorId: "g1", text: "T", examTypeId: "t1" });
      expect(tx.questionToClass.createMany.mock.calls[0][0].data).toEqual([
        { questionId: "baru", classId: "k1" },
        { questionId: "baru", classId: "k2" },
      ]);
    });

    it("gagal bila soal arsip tidak ketemu", async () => {
      vi.mocked(prisma.question.findMany).mockResolvedValue([] as never);
      expect((await ambilDariArsip(["x"], "m1", "t1", "k1")).success).toBe(false);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });
  });
});
