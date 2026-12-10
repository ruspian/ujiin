import { describe, expect, it } from "vitest";
import { pickExamForStudent, startBlockedReason } from "@/lib/student-exams";

const at = (h: number) => new Date(2026, 11, 10, h);
const utama = { id: "utama", parentExamId: null, startTime: at(8) };
const susulan = { id: "susulan", parentExamId: "induk", startTime: at(7) };

describe("pickExamForStudent", () => {
  it("jadwal utama didahulukan walau susulan mulai lebih awal", () => {
    expect(pickExamForStudent([susulan, utama], [])?.id).toBe("utama");
  });
  it("susulan tampil setelah ujian utama diselesaikan", () => {
    const done = [{ examId: "utama", status: "SUBMITTED" }];
    expect(pickExamForStudent([susulan, utama], done)?.id).toBe("susulan");
  });
  it("ujian yang sedang dikerjakan tetap tampil agar bisa dilanjutkan", () => {
    const ongoing = [{ examId: "susulan", status: "ONGOING" }];
    expect(pickExamForStudent([susulan, utama], ongoing)?.id).toBe("susulan");
  });
  it("null bila semua sudah selesai", () => {
    const done = [
      { examId: "utama", status: "SUBMITTED" },
      { examId: "susulan", status: "SUBMITTED" },
    ];
    expect(pickExamForStudent([susulan, utama], done)).toBeNull();
  });
});

describe("startBlockedReason", () => {
  it("susulan ditolak selama ujian utama belum selesai", () => {
    expect(startBlockedReason(susulan, [susulan, utama], [])).toMatch(/lebih dulu/);
  });
  it("susulan boleh setelah ujian utama selesai", () => {
    const done = [{ examId: "utama", status: "SUBMITTED" }];
    expect(startBlockedReason(susulan, [susulan, utama], done)).toBeNull();
  });
  it("tidak boleh memulai ujian lain saat ada yang berjalan", () => {
    const ongoing = [{ examId: "utama", status: "ONGOING" }];
    expect(startBlockedReason(susulan, [susulan, utama], ongoing)).toMatch(/sedang berjalan/);
  });
  it("melanjutkan ujian yang berjalan selalu boleh", () => {
    const ongoing = [{ examId: "susulan", status: "ONGOING" }];
    expect(startBlockedReason(susulan, [susulan, utama], ongoing)).toBeNull();
  });
  it("jadwal utama tidak pernah diblok oleh susulan", () => {
    expect(startBlockedReason(utama, [susulan, utama], [])).toBeNull();
  });
});

describe("ujian CHEATED tidak menutupi ujian lain", () => {
  const base = new Date("2026-12-10T01:00:00Z");
  const exam = (id: string, mins: number) => ({
    id,
    parentExamId: null,
    startTime: new Date(base.getTime() + mins * 60_000),
  });

  it("ujian berikutnya ditampilkan bila yang pertama terblokir", () => {
    const picked = pickExamForStudent(
      [exam("a", 0), exam("b", 30)],
      [{ examId: "a", status: "CHEATED" }],
    );
    expect(picked?.id).toBe("b");
  });

  it("bila hanya itu, tetap ditampilkan", () => {
    const picked = pickExamForStudent([exam("a", 0)], [{ examId: "a", status: "CHEATED" }]);
    expect(picked?.id).toBe("a");
  });
});
