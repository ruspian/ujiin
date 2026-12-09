import { beforeEach, describe, expect, test, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { purgeSignaturesOlderThan } from "@/lib/purge-signatures";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    academicYear: { findUnique: vi.fn(), findMany: vi.fn() },
    attendance: { updateMany: vi.fn() },
    beritaAcara: { findMany: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  },
}));

describe("purgeSignaturesOlderThan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(prisma.academicYear.findUnique).mockResolvedValue({
      createdAt: new Date("2026-07-01"),
    } as never);
    vi.mocked(prisma.academicYear.findMany).mockResolvedValue([{ id: "lama" }] as never);
    vi.mocked(prisma.attendance.updateMany).mockResolvedValue({ count: 30 } as never);
    vi.mocked(prisma.$transaction).mockResolvedValue([] as never);
  });

  test("hanya semester yang dibuat lebih dulu yang dibersihkan", async () => {
    vi.mocked(prisma.beritaAcara.findMany).mockResolvedValue([] as never);
    await purgeSignaturesOlderThan("baru");

    const where = vi.mocked(prisma.academicYear.findMany).mock.calls[0][0]?.where;
    expect(where).toMatchObject({
      id: { not: "baru" },
      createdAt: { lt: new Date("2026-07-01") },
    });
    expect(vi.mocked(prisma.attendance.updateMany).mock.calls[0][0]).toMatchObject({
      where: { exam: { academicYearId: { in: ["lama"] } } },
      data: { signature: "" },
    });
  });

  test("tanda tangan pengawas dibuang, isian lain tetap", async () => {
    vi.mocked(prisma.beritaAcara.findMany).mockResolvedValue([
      { id: "b1", data: { TTD_PENGAWAS: "data:x", CATATAN: "tertib" } },
      { id: "b2", data: { CATATAN: "nihil" } },
    ] as never);
    const res = await purgeSignaturesOlderThan("baru");

    expect(res).toEqual({ attendances: 30, supervisors: 1 });
    expect(prisma.beritaAcara.update).toHaveBeenCalledTimes(1);
    expect(vi.mocked(prisma.beritaAcara.update).mock.calls[0][0]).toMatchObject({
      where: { id: "b1" },
      data: { data: { CATATAN: "tertib" } },
    });
  });

  test("tanpa semester yang lebih lama tidak ada yang dihapus", async () => {
    vi.mocked(prisma.academicYear.findMany).mockResolvedValue([] as never);
    const res = await purgeSignaturesOlderThan("baru");
    expect(res).toEqual({ attendances: 0, supervisors: 0 });
    expect(prisma.attendance.updateMany).not.toHaveBeenCalled();
  });
});
