import { describe, test, expect } from "vitest";
import { changesScoring } from "@/lib/question-lock";

const base = { type: "MULTIPLE_CHOICE", score: 10, correctAnswer: "B", optionCount: 4 };

describe("changesScoring", () => {
  test("perbaikan teks saja tidak mengubah penilaian", () => {
    expect(changesScoring(base, { ...base })).toBe(false);
  });
  test.each([
    { type: "ESSAY" },
    { score: 20 },
    { correctAnswer: "C" },
    { optionCount: 5 },
  ])("perubahan %o dianggap memengaruhi nilai", (patch) => {
    expect(changesScoring(base, { ...base, ...patch })).toBe(true);
  });
});
