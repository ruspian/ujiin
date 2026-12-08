import type { AnswersMap, AnswerValue, ClientQuestion } from "@/types/ruang-ujian";

const TYPE_ORDER: Record<string, number> = {
  MULTIPLE_CHOICE: 1,
  MULTIPLE_CHOICE_COMPLEX: 2,
  MATCHING: 3,
  TRUE_FALSE: 4,
  ESSAY: 5,
};
const UNKNOWN_TYPE_ORDER = 99;

export const QUESTION_TYPE_LABEL: Record<string, string> = {
  MULTIPLE_CHOICE: "Pilihan Ganda",
  MULTIPLE_CHOICE_COMPLEX: "Pilihan Ganda Kompleks",
  MATCHING: "Menjodohkan",
  ESSAY: "Uraian / Esai",
  TRUE_FALSE: "Benar / Salah",
};

/** Urutan tampil: pilihan ganda, kompleks, menjodohkan, benar/salah, esai (stabil dalam tiap jenis). */
export const sortQuestionsByType = (questions: ClientQuestion[]): ClientQuestion[] =>
  [...questions].sort(
    (a, b) =>
      (TYPE_ORDER[a.type] || UNKNOWN_TYPE_ORDER) - (TYPE_ORDER[b.type] || UNKNOWN_TYPE_ORDER),
  );

/** Sisa detik dari deadline (ms), dikoreksi selisih jam server-HP; tidak pernah negatif. */
export const secondsRemaining = (deadlineMs: number, clockOffsetMs: number, nowMs: number): number =>
  Math.max(0, Math.floor((deadlineMs - (nowMs + clockOffsetMs)) / 1000));

/** Sisa waktu awal (detik) menurut jam server saat halaman dimuat. */
export const initialSecondsLeft = (endTime: Date | string, serverTime: Date | string): number => {
  const difference = new Date(endTime).getTime() - new Date(serverTime).getTime();
  return difference > 0 ? Math.floor(difference / 1000) : 0;
};

const pad = (value: number) => value.toString().padStart(2, "0");

export const formatTime = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
};

export const hasAnswer = (answer: AnswerValue | undefined): boolean => {
  if (answer === undefined) return false;
  if (Array.isArray(answer)) return answer.length > 0;
  if (typeof answer === "object") return Object.keys(answer).length > 0;
  return answer !== "";
};

/** Pilihan ganda kompleks: pilih/lepas satu opsi dari daftar jawaban. */
export const toggleComplexChoice = (current: AnswerValue | undefined, value: string): string[] => {
  const values = (current as string[]) || [];
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
};

export const withAnswer = (
  answers: AnswersMap,
  questionId: string,
  value: AnswerValue,
): AnswersMap => ({ ...answers, [questionId]: value });

export const withMatch = (
  answers: AnswersMap,
  questionId: string,
  left: string,
  right: string,
): AnswersMap => {
  const matches = (answers[questionId] as Record<string, string>) || {};
  return withAnswer(answers, questionId, { ...matches, [left]: right });
};

export const withoutMatch = (answers: AnswersMap, questionId: string, left: string): AnswersMap => {
  const matches = { ...((answers[questionId] as Record<string, string>) || {}) };
  delete matches[left];
  return withAnswer(answers, questionId, matches);
};
