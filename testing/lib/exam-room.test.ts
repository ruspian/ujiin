import { describe, expect, test } from "vitest";
import {
  formatTime,
  hasAnswer,
  initialSecondsLeft,
  secondsRemaining,
  sortQuestionsByType,
  toggleComplexChoice,
  withMatch,
  withoutMatch,
} from "@/lib/exam-room";
import type { ClientQuestion } from "@/types/ruang-ujian";

const q = (id: string, type: string) => ({ id, type, text: "", score: 1, options: [] }) as unknown as ClientQuestion;

describe("exam-room", () => {
  test("urutan soal per jenis, stabil dalam jenis yang sama", () => {
    const sorted = sortQuestionsByType([
      q("e1", "ESSAY"), q("m1", "MATCHING"), q("p1", "MULTIPLE_CHOICE"),
      q("t1", "TRUE_FALSE"), q("p2", "MULTIPLE_CHOICE"), q("k1", "MULTIPLE_CHOICE_COMPLEX"),
    ]);
    expect(sorted.map((x) => x.id)).toEqual(["p1", "p2", "k1", "m1", "t1", "e1"]);
  });

  test("sisa waktu dari deadline + selisih jam server, tidak negatif", () => {
    expect(secondsRemaining(10_000, 0, 4_000)).toBe(6);
    expect(secondsRemaining(10_000, 2_000, 4_000)).toBe(4); // jam server lebih maju 2 dtk
    expect(secondsRemaining(10_000, 0, 20_000)).toBe(0);
    expect(initialSecondsLeft("2026-01-01T00:10:00Z", "2026-01-01T00:00:00Z")).toBe(600);
    expect(initialSecondsLeft("2026-01-01T00:00:00Z", "2026-01-01T00:10:00Z")).toBe(0);
  });

  test("format waktu", () => {
    expect(formatTime(65)).toBe("01:05");
    expect(formatTime(3725)).toBe("01:02:05");
  });

  test("jawaban terisi atau belum", () => {
    expect(hasAnswer(undefined)).toBe(false);
    expect(hasAnswer("")).toBe(false);
    expect(hasAnswer("A")).toBe(true);
    expect(hasAnswer([])).toBe(false);
    expect(hasAnswer(["A"])).toBe(true);
    expect(hasAnswer({})).toBe(false);
    expect(hasAnswer({ a: "b" })).toBe(true);
  });

  test("pilihan kompleks: pilih dan lepas", () => {
    expect(toggleComplexChoice(undefined, "A")).toEqual(["A"]);
    expect(toggleComplexChoice(["A"], "B")).toEqual(["A", "B"]);
    expect(toggleComplexChoice(["A", "B"], "A")).toEqual(["B"]);
  });

  test("menjodohkan: pasangkan dan lepas tanpa mengubah jawaban lain", () => {
    const base = { q1: "A", q2: { x: "1" } };
    const added = withMatch(base, "q2", "y", "2");
    expect(added.q2).toEqual({ x: "1", y: "2" });
    expect(added.q1).toBe("A");
    expect(withoutMatch(added, "q2", "x").q2).toEqual({ y: "2" });
    expect(base.q2).toEqual({ x: "1" }); // input tidak diubah
  });
});
