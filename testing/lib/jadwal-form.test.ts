import { describe, expect, test } from "vitest";
import { calcDurationMinutes, isBasicInfoComplete, buildExamPayload, type JadwalFormValues } from "@/lib/jadwal-form";

const values: JadwalFormValues = {
  subjectId: "s", examTypeId: "t", academicYearId: "y", supervisorId: "",
  examDate: "2026-12-10", startTime: "07:00", endTime: "09:30", duration: 150,
  randomizeQuestions: true, shuffleOptions: false, showResult: false,
};

describe("jadwal-form", () => {
  test("durasi biasa dan lewat tengah malam", () => {
    expect(calcDurationMinutes("07:00", "09:30")).toBe(150);
    expect(calcDurationMinutes("23:00", "01:00")).toBe(120);
  });
  test("validasi info dasar", () => {
    expect(isBasicInfoComplete("PTS", values)).toBe(true);
    expect(isBasicInfoComplete("  ", values)).toBe(false);
    expect(isBasicInfoComplete("PTS", { ...values, examDate: "" })).toBe(false);
  });
  test("payload memakai zona WITA dan pengawas kosong jadi undefined", () => {
    const p = buildExamPayload(" PTS ", values, ["c1"], "PUBLISHED");
    expect(p.title).toBe("PTS");
    expect(p.startTime).toBe("2026-12-10T07:00:00+08:00");
    expect(p.supervisorId).toBeUndefined();
    expect(p.classes).toEqual(["c1"]);
  });
});
