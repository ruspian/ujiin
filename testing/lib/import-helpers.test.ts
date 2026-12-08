import { describe, expect, test } from "vitest";
import { validateStudentRows } from "@/lib/student-import";
import { assignRandomSessions } from "@/lib/session-assign";
import { parseExcelQuestion } from "@/lib/question-import";
import type { ExcelRow } from "@/types/question";

describe("validateStudentRows", () => {
  const lookups = {
    classMap: new Map([["x tkj", "c1"]]),
    religionMap: new Map([["islam", "r1"]]),
    existingNisn: new Set(["111"]),
  };
  const row = (patch = {}) => ({ nisn: "222", name: " Ani ", className: "X TKJ", religion: "", ...patch });

  test("baris valid dirapikan; agama kosong = null", () => {
    const { validStudents, errors } = validateStudentRows([row()], lookups);
    expect(errors).toEqual([]);
    expect(validStudents).toEqual([{ nisn: "222", name: "Ani", classId: "c1", religionId: null }]);
  });

  test("melaporkan nomor baris untuk tiap jenis kesalahan", () => {
    const { validStudents, errors } = validateStudentRows(
      [row({ name: "" }), row({ nisn: "111" }), row({ className: "Z" }), row({ religion: "Hindu" }), row({ religion: "Islam" })],
      lookups,
    );
    expect(validStudents).toHaveLength(1);
    expect(errors).toEqual([
      "Baris 2: Data tidak lengkap",
      "Baris 3: NISN 111 sudah terdaftar",
      "Baris 4: Kelas 'Z' tidak ditemukan",
      "Baris 5: Agama 'Hindu' tidak terdaftar di sistem",
    ]);
  });

  test("NISN ganda dalam file yang sama ditolak", () => {
    const { validStudents, errors } = validateStudentRows([row(), row()], lookups);
    expect(validStudents).toHaveLength(1);
    expect(errors).toEqual(["Baris 3: NISN 222 sudah terdaftar"]);
  });
});

describe("assignRandomSessions", () => {
  test("dibagi bergiliran ke semua sesi", () => {
    const result = assignRandomSessions(["a", "b", "c", "d", "e"], 2, () => 0.5);
    expect(result.map((r) => r.session)).toEqual(["Sesi 1", "Sesi 2", "Sesi 1", "Sesi 2", "Sesi 1"]);
    expect(new Set(result.map((r) => r.id)).size).toBe(5);
  });
});

describe("parseExcelQuestion", () => {
  const base = { Teks_Soal: "Apa?", Opsi_A: "a", Opsi_B: "b", Kunci_Jawaban: " b " } as ExcelRow;

  test("pilihan ganda: opsi terisi saja, kunci dirapikan", () => {
    expect(parseExcelQuestion(base)).toEqual({
      type: "MULTIPLE_CHOICE",
      score: 10,
      text: "<p>Apa?</p>",
      options: [{ id: "A", text: "a" }, { id: "B", text: "b" }],
      correctAnswer: "B",
    });
  });

  test("benar/salah dan esai", () => {
    expect(parseExcelQuestion({ ...base, Tipe_Soal: "benar salah", Kunci_Jawaban: "salah" })).toMatchObject({
      type: "TRUE_FALSE", correctAnswer: "SALAH", options: [],
    });
    expect(parseExcelQuestion({ ...base, Tipe_Soal: "TRUE_FALSE", Kunci_Jawaban: "apa saja" }).correctAnswer).toBe("BENAR");
    expect(parseExcelQuestion({ ...base, Tipe_Soal: "ESSAY", Skor: 20 })).toMatchObject({ type: "ESSAY", score: 20, options: [] });
  });

  test("menjodohkan: skor = jumlah poin, default poin 5", () => {
    const q = parseExcelQuestion(
      { ...base, Tipe_Soal: "MATCHING", Opsi_A: "1|a|3", Opsi_B: "2|b", Opsi_C: "rusak" },
      () => 0.5,
    );
    expect(q.score).toBe(8);
    expect(q.options).toEqual({ left: ["1", "2"], right: ["a", "b"] });
    expect(JSON.parse(q.correctAnswer)).toEqual([
      { left: "1", right: "a", point: 3 },
      { left: "2", right: "b", point: 5 },
    ]);
  });
});
