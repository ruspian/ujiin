import type { OptionData, QuestionType } from "@/types/question";
import type { Prisma } from "@prisma/client";

export const OPTION_IDS = ["A", "B", "C", "D", "E"] as const;
export type OptionId = (typeof OPTION_IDS)[number];
export type OptionTexts = Record<OptionId, string>;
export type TrueFalseAnswer = "BENAR" | "SALAH";
export type MatchingPair = { left: string; right: string; point: number };

export type QuestionInitialData = {
  type: QuestionType;
  text: string;
  score: number;
  options: Prisma.JsonValue;
  correctAnswer: string;
};

const EMPTY_HTML = "<p></p>";
export const DEFAULT_SCORE = 10;
export const DEFAULT_MATCHING_POINT = 5;

export const newMatchingPair = (): MatchingPair => ({
  left: "",
  right: "",
  point: DEFAULT_MATCHING_POINT,
});

const isOptionId = (id: string): id is OptionId => (OPTION_IDS as readonly string[]).includes(id);

const hasContent = (html: string) => Boolean(html) && html !== EMPTY_HTML;

const isChoiceType = (type: QuestionType) =>
  type === "MULTIPLE_CHOICE" || type === "MULTIPLE_CHOICE_COMPLEX";

// ----------------------------------------------------------- nilai awal (edit)

export const initialOptionTexts = (initialData?: QuestionInitialData): OptionTexts => {
  const texts: OptionTexts = { A: "", B: "", C: "", D: "", E: "" };
  if (!initialData || !isChoiceType(initialData.type)) return texts;
  if (!Array.isArray(initialData.options)) return texts;

  for (const opt of initialData.options as unknown[]) {
    if (typeof opt !== "object" || opt === null || !("id" in opt) || !("text" in opt)) continue;
    const { id, text } = opt as { id: string; text: string };
    if (isOptionId(id)) texts[id] = text;
  }
  return texts;
};

export const initialCorrectSingle = (initialData?: QuestionInitialData): string =>
  initialData?.type === "MULTIPLE_CHOICE" ? initialData.correctAnswer : "A";

export const initialCorrectMultiple = (initialData?: QuestionInitialData): string[] =>
  initialData?.type === "MULTIPLE_CHOICE_COMPLEX"
    ? initialData.correctAnswer.split(",").filter(Boolean)
    : [];

export const initialEssayAnswer = (initialData?: QuestionInitialData): string =>
  initialData?.type === "ESSAY" ? initialData.correctAnswer : "";

export const initialTrueFalse = (initialData?: QuestionInitialData): TrueFalseAnswer =>
  initialData?.type === "TRUE_FALSE" ? (initialData.correctAnswer as TrueFalseAnswer) : "BENAR";

export const initialMatchingPairs = (initialData?: QuestionInitialData): MatchingPair[] => {
  if (initialData?.type === "MATCHING") {
    try {
      return JSON.parse(initialData.correctAnswer) as MatchingPair[];
    } catch (error) {
      console.error("Gagal parse pasangan menjodohkan", error);
    }
  }
  return [newMatchingPair(), newMatchingPair()];
};

// ------------------------------------------------------------------ hasil form

export const totalMatchingScore = (pairs: MatchingPair[]): number =>
  pairs.reduce((sum, pair) => sum + (Number(pair.point) || 0), 0);

export type QuestionFormState = {
  type: QuestionType;
  text: string;
  score: number;
  options: OptionTexts;
  correctSingle: string;
  correctMultiple: string[];
  essayAnswer: string;
  trueFalse: TrueFalseAnswer;
  matchingPairs: MatchingPair[];
};

export type QuestionDraft =
  | { ok: true; options: OptionData; correctAnswer: string; score: number }
  | { ok: false; message: string };

const fail = (message: string): QuestionDraft => ({ ok: false, message });

/** Opsi A dan B wajib; C-E hanya ikut bila diisi. */
const buildChoiceOptions = (options: OptionTexts): OptionData | null => {
  if (!hasContent(options.A) || !hasContent(options.B)) return null;
  return OPTION_IDS.filter((id) => id === "A" || id === "B" || hasContent(options[id])).map(
    (id) => ({ id, text: options[id] }),
  );
};

const isMatchingPairFilled = (pair: MatchingPair) =>
  hasContent(pair.left) && pair.left.trim() !== "" && hasContent(pair.right) && pair.right.trim() !== "";

/** Validasi isian lalu susun opsi, kunci jawaban, dan skor yang dikirim ke server. */
export const buildQuestionDraft = (state: QuestionFormState): QuestionDraft => {
  const { type } = state;
  if (!state.text || state.text === EMPTY_HTML || state.text.trim() === "") {
    return fail("Teks pertanyaan wajib diisi!");
  }

  if (isChoiceType(type)) {
    const options = buildChoiceOptions(state.options);
    if (!options) return fail("Minimal Opsi A dan B harus diisi!");
    if (type === "MULTIPLE_CHOICE") {
      return { ok: true, options, correctAnswer: state.correctSingle, score: state.score };
    }
    if (state.correctMultiple.length < 1) return fail("Pilih minimal 1 jawaban benar!");
    return {
      ok: true,
      options,
      correctAnswer: state.correctMultiple.join(","),
      score: state.score,
    };
  }

  if (type === "TRUE_FALSE") {
    return { ok: true, options: [], correctAnswer: state.trueFalse, score: state.score };
  }

  if (type === "ESSAY") {
    if (!state.essayAnswer) return fail("Kunci jawaban / rubrik penilaian wajib diisi!");
    return { ok: true, options: [], correctAnswer: state.essayAnswer, score: state.score };
  }

  // MATCHING
  if (!state.matchingPairs.every(isMatchingPairFilled)) {
    return fail("Semua baris menjodohkan harus diisi!");
  }
  return {
    ok: true,
    options: {
      left: state.matchingPairs.map((p) => p.left),
      right: state.matchingPairs.map((p) => p.right).sort(() => Math.random() - 0.5),
    },
    correctAnswer: JSON.stringify(state.matchingPairs),
    score: totalMatchingScore(state.matchingPairs),
  };
};
