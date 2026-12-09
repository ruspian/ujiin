import { describe, expect, it } from "vitest";
import { releasedResultRows } from "@/lib/student-results";

const attempt = (over: {
  score?: number | null;
  status?: string;
  released?: boolean;
  day?: number;
  parent?: string | null;
}) => ({
  score: over.score === undefined ? 80.4 : over.score,
  status: over.status ?? "SUBMITTED",
  exam: {
    id: `e${over.day ?? 1}`,
    parentExamId: over.parent ?? null,
    startTime: new Date(2026, 11, over.day ?? 1),
    resultsReleasedAt: over.released === false ? null : new Date(),
    subject: { name: "PKn" },
    examType: { name: "PAS" },
  },
});

describe("releasedResultRows", () => {
  it("hanya yang sudah dibagikan, selesai, dan bernilai", () => {
    const rows = releasedResultRows([
      attempt({ day: 1 }),
      attempt({ day: 2, released: false }),
      attempt({ day: 3, status: "ONGOING" }),
      attempt({ day: 4, score: null }),
    ]);
    expect(rows.map((r) => r.examId)).toEqual(["e1"]);
  });
  it("membulatkan nilai dan menandai susulan", () => {
    const [row] = releasedResultRows([attempt({ parent: "induk" })]);
    expect(row).toMatchObject({ score: 80, isMakeup: true });
  });
  it("terbaru di atas", () => {
    const rows = releasedResultRows([attempt({ day: 1 }), attempt({ day: 5 })]);
    expect(rows.map((r) => r.examId)).toEqual(["e5", "e1"]);
  });
});
