import { describe, test, expect } from "vitest";
import { rekapStudentsWhere } from "@/lib/rekap-students-where";

describe("rekapStudentsWhere", () => {
  const where = rekapStudentsWhere({ classId: "tkj", yearId: "y1", subjectId: "m1" });

  test("siswa aktif hanya dari kelas yang dipilih", () => {
    expect(where.OR?.[0]).toEqual({ classId: "tkj", status: "ACTIVE" });
  });

  test("siswa yang pernah ikut ujian kelas itu tetap masuk walau sudah pindah kelas", () => {
    const branch = where.OR?.[1] as { classId?: string; attempts: unknown };
    expect(branch.classId).toBeUndefined();
    expect(branch.attempts).toEqual({
      some: {
        exam: {
          academicYearId: "y1",
          subjectId: "m1",
          classes: { some: { id: "tkj" } },
        },
      },
    });
  });
});
