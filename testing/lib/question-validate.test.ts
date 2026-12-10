import { describe, test, expect } from "vitest";
import { parseExcelQuestion, validateExcelQuestion } from "@/lib/question-import";
import type { ExcelRow } from "@/types/question";

const check = (row: Partial<ExcelRow>) => {
  const full = { Teks_Soal: "Soal?", Tipe_Soal: "MULTIPLE_CHOICE", ...row } as ExcelRow;
  return validateExcelQuestion(full, parseExcelQuestion(full));
};

describe("validateExcelQuestion", () => {
  test("soal pilihan ganda lengkap lolos", () => {
    expect(check({ Opsi_A: "a", Opsi_B: "b", Kunci_Jawaban: "B", Skor: 10 })).toBeNull();
  });
  test("kunci kosong ditolak", () => {
    expect(check({ Opsi_A: "a", Opsi_B: "b" })).toContain("Kunci");
  });
  test("kunci di luar pilihan yang terisi ditolak", () => {
    expect(check({ Opsi_A: "a", Opsi_B: "b", Kunci_Jawaban: "F" })).toContain("tidak ada");
    expect(check({ Opsi_A: "a", Opsi_B: "b", Kunci_Jawaban: "D" })).toContain("tidak ada");
  });
  test("skor negatif ditolak", () => {
    expect(check({ Opsi_A: "a", Opsi_B: "b", Kunci_Jawaban: "A", Skor: -5 })).toContain("Skor");
  });
  test("teks kosong ditolak", () => {
    expect(check({ Teks_Soal: "  ", Opsi_A: "a", Opsi_B: "b", Kunci_Jawaban: "A" })).toContain("kosong");
  });
  test("esai dan benar/salah tidak butuh pilihan", () => {
    expect(check({ Tipe_Soal: "ESSAY" })).toBeNull();
    expect(check({ Tipe_Soal: "TRUE_FALSE", Kunci_Jawaban: "SALAH" })).toBeNull();
  });
});
