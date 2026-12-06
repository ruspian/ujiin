import { describe, it, expect } from "vitest";
import {
  formatTime,
  sortQuestionsByType,
  withAnswer,
  withMatch,
  withoutMatch,
} from "@/lib/exam-answers";

describe("formatTime", () => {
  it("menit:detik di bawah 1 jam, jam:menit:detik di atasnya", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(125)).toBe("02:05");
    expect(formatTime(3725)).toBe("01:02:05");
  });
});

describe("sortQuestionsByType", () => {
  it("mengelompokkan per tipe dan menjaga urutan di dalam tipe", () => {
    const qs = [
      { id: 1, type: "ESSAY" },
      { id: 2, type: "MATCHING" },
      { id: 3, type: "MULTIPLE_CHOICE" },
      { id: 4, type: "MULTIPLE_CHOICE" },
      { id: 5, type: "TIPE_BARU" },
    ];
    expect(sortQuestionsByType(qs).map((q) => q.id)).toEqual([3, 4, 2, 1, 5]);
    expect(qs[0].id).toBe(1);
  });
});

describe("withAnswer", () => {
  it("mengganti jawaban biasa tanpa mengubah objek asal", () => {
    const a = { q1: "a" };
    expect(withAnswer(a, "q1", "b", false)).toEqual({ q1: "b" });
    expect(a).toEqual({ q1: "a" });
  });
  it("kompleks: tambah lalu hapus pilihan", () => {
    const a1 = withAnswer({}, "q", "a", true);
    const a2 = withAnswer(a1, "q", "b", true);
    expect(a2).toEqual({ q: ["a", "b"] });
    expect(withAnswer(a2, "q", "a", true)).toEqual({ q: ["b"] });
  });
});

describe("withMatch / withoutMatch", () => {
  it("menambah dan menghapus pasangan", () => {
    const a1 = withMatch({}, "q", "L1", "R1");
    const a2 = withMatch(a1, "q", "L2", "R2");
    expect(a2).toEqual({ q: { L1: "R1", L2: "R2" } });
    expect(withoutMatch(a2, "q", "L1")).toEqual({ q: { L2: "R2" } });
    expect(a2).toEqual({ q: { L1: "R1", L2: "R2" } });
  });
});
