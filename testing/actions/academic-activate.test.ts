import { beforeEach, describe, expect, test, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-role";
import { setActiveAcademicYear } from "@/actions/academic";
import { AcademicYearSchema } from "@/schemas/academicSchema";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    academicYear: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(async (ops: unknown[]) => ops),
  },
}));
vi.mock("@/lib/require-role", () => ({ requireRole: vi.fn() }));
vi.mock("@/lib/purge-signatures", () => ({
  purgeSignaturesOlderThan: vi.fn(async () => ({ attendances: 0, supervisors: 0 })),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const form = (id: string) => {
  const f = new FormData();
  f.set("id", id);
  return f;
};

describe("setActiveAcademicYear", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireRole).mockResolvedValue({ id: "a1", role: "ADMIN" } as never);
  });

  test("ID tidak dikenal tidak menonaktifkan tahun yang sedang aktif", async () => {
    vi.mocked(prisma.academicYear.findUnique).mockResolvedValue(null);
    const res = await setActiveAcademicYear(form("ngawur"));
    expect(res.success).toBe(false);
    expect(prisma.academicYear.updateMany).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  test("pergantian berjalan dalam satu transaksi", async () => {
    vi.mocked(prisma.academicYear.findUnique).mockResolvedValue({ id: "y2" } as never);
    const res = await setActiveAcademicYear(form("y2"));
    expect(res.success).toBe(true);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
});

describe("format tahun ajaran", () => {
  test.each(["2025/2026", " 2026/2027 "])("%s diterima", (year) => {
    expect(AcademicYearSchema.safeParse({ year, semester: "GANJIL" }).success).toBe(true);
  });
  test.each(["2025-2026", "2025/26", "2025/2027", "", "abc"])("%s ditolak", (year) => {
    expect(AcademicYearSchema.safeParse({ year, semester: "GANJIL" }).success).toBe(false);
  });
});
