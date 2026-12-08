import { describe, expect, test } from "vitest";
import {
  buildQuestionDraft,
  initialOptionTexts,
  totalMatchingScore,
  type QuestionFormState,
} from "@/lib/question-form";

const base: QuestionFormState = {
  type: "MULTIPLE_CHOICE",
  text: "<p>Apa?</p>",
  score: 10,
  options: { A: "<p>a</p>", B: "<p>b</p>", C: "", D: "<p></p>", E: "<p>e</p>" },
  correctSingle: "B",
  correctMultiple: [],
  essayAnswer: "",
  trueFalse: "BENAR",
  matchingPairs: [],
};

describe("question-form", () => {
  test("teks kosong ditolak", () => {
    expect(buildQuestionDraft({ ...base, text: "<p></p>" })).toEqual({
      ok: false,
      message: "Teks pertanyaan wajib diisi!",
    });
  });

  test("pilihan ganda: opsi kosong dilewati, A/B wajib", () => {
    const draft = buildQuestionDraft(base);
    expect(draft).toMatchObject({ ok: true, correctAnswer: "B", score: 10 });
    if (draft.ok) expect(draft.options).toEqual([
      { id: "A", text: "<p>a</p>" },
      { id: "B", text: "<p>b</p>" },
      { id: "E", text: "<p>e</p>" },
    ]);
    expect(buildQuestionDraft({ ...base, options: { ...base.options, B: "" } })).toMatchObject({
      ok: false,
      message: "Minimal Opsi A dan B harus diisi!",
    });
  });

  test("pilihan ganda kompleks butuh minimal satu kunci", () => {
    const kompleks = { ...base, type: "MULTIPLE_CHOICE_COMPLEX" as const };
    expect(buildQuestionDraft(kompleks)).toMatchObject({ ok: false, message: "Pilih minimal 1 jawaban benar!" });
    expect(buildQuestionDraft({ ...kompleks, correctMultiple: ["A", "E"] })).toMatchObject({
      ok: true,
      correctAnswer: "A,E",
    });
  });

  test("esai wajib punya kunci; benar/salah tanpa opsi", () => {
    expect(buildQuestionDraft({ ...base, type: "ESSAY" })).toMatchObject({ ok: false });
    expect(buildQuestionDraft({ ...base, type: "TRUE_FALSE", trueFalse: "SALAH" })).toEqual({
      ok: true,
      options: [],
      correctAnswer: "SALAH",
      score: 10,
    });
  });

  test("menjodohkan: skor = jumlah poin, baris kosong ditolak", () => {
    const pairs = [
      { left: "<p>1</p>", right: "<p>a</p>", point: 5 },
      { left: "<p>2</p>", right: "<p>b</p>", point: 7 },
    ];
    expect(totalMatchingScore(pairs)).toBe(12);
    expect(buildQuestionDraft({ ...base, type: "MATCHING", matchingPairs: pairs })).toMatchObject({
      ok: true,
      score: 12,
    });
    expect(
      buildQuestionDraft({ ...base, type: "MATCHING", matchingPairs: [...pairs, { left: "", right: "x", point: 1 }] }),
    ).toMatchObject({ ok: false, message: "Semua baris menjodohkan harus diisi!" });
  });

  test("nilai awal opsi dari data edit", () => {
    const texts = initialOptionTexts({
      type: "MULTIPLE_CHOICE",
      text: "t",
      score: 1,
      correctAnswer: "A",
      options: [{ id: "A", text: "x" }, { id: "Z", text: "abaikan" }],
    });
    expect(texts).toEqual({ A: "x", B: "", C: "", D: "", E: "" });
  });
});
