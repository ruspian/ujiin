import type { AnswerValue, AnswersMap } from "@/types/ruang-ujian";

const TYPE_ORDER: Record<string, number> = {
  MULTIPLE_CHOICE: 1,
  MULTIPLE_CHOICE_COMPLEX: 2,
  MATCHING: 3,
  TRUE_FALSE: 4,
  ESSAY: 5,
};

/** Urutan tampil soal: dikelompokkan per tipe, urutan asli dipertahankan di dalam tipe. */
export const sortQuestionsByType = <T extends { type: string }>(
  questions: T[],
): T[] =>
  [...questions].sort(
    (a, b) => (TYPE_ORDER[a.type] || 99) - (TYPE_ORDER[b.type] || 99),
  );

/** 3725 -> "01:02:05", 125 -> "02:05". */
export const formatTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = m.toString().padStart(2, "0");
  const ss = s.toString().padStart(2, "0");
  return h > 0 ? `${h.toString().padStart(2, "0")}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** Pilihan ganda biasa: ganti jawaban. Kompleks: tambah/hapus pilihan. */
export const withAnswer = (
  answers: AnswersMap,
  questionId: string,
  value: string,
  isComplex: boolean,
): AnswersMap => {
  let next: AnswerValue = value;
  if (isComplex) {
    const current = (answers[questionId] as string[]) || [];
    next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
  }
  return { ...answers, [questionId]: next };
};

export const withMatch = (
  answers: AnswersMap,
  questionId: string,
  left: string,
  right: string,
): AnswersMap => {
  const current = (answers[questionId] as Record<string, string>) || {};
  return { ...answers, [questionId]: { ...current, [left]: right } };
};

export const withoutMatch = (
  answers: AnswersMap,
  questionId: string,
  left: string,
): AnswersMap => {
  const current = { ...((answers[questionId] as Record<string, string>) || {}) };
  delete current[left];
  return { ...answers, [questionId]: current };
};

/** Soal dianggap terjawab bila ada isi: teks, minimal satu pilihan, atau minimal satu pasangan. */
export const isAnswered = (answer: AnswerValue | undefined): boolean => {
  if (answer === undefined) return false;
  if (Array.isArray(answer)) return answer.length > 0;
  if (typeof answer === "object") return Object.keys(answer).length > 0;
  return answer !== "";
};
