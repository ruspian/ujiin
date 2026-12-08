import { describe, expect, test, vi } from "vitest";
import { isAnswered, parseMatchPairs, parseStudentAnswers } from "@/lib/student-answers";

describe("student-answers", () => {
  test("parse jawaban dari string JSON, objek, atau kosong", () => {
    expect(parseStudentAnswers('{"q1":"A"}')).toEqual({ q1: "A" });
    expect(parseStudentAnswers({ q1: ["A", "B"] })).toEqual({ q1: ["A", "B"] });
    expect(parseStudentAnswers(null)).toEqual({});
  });

  test("JSON rusak tidak melempar error", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(parseStudentAnswers("{rusak")).toEqual({});
    expect(parseMatchPairs("bukan json")).toEqual([]);
    spy.mockRestore();
  });

  test("isAnswered", () => {
    expect(isAnswered("A")).toBe(true);
    expect(isAnswered("")).toBe(false);
    expect(isAnswered(undefined)).toBe(false);
    expect(isAnswered([])).toBe(true);
  });
});
