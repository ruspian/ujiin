export type AnswerValue = string | string[] | Record<string, string>;
export type AnswerMap = Record<string, AnswerValue>;
export type OptionMC = { id: string; text: string };
export type MatchPair = { left: string; right: string; point: number };

/** Jawaban siswa tersimpan sebagai JSON (string) atau objek; gagal parse = dianggap kosong. */
export const parseStudentAnswers = (raw: unknown): AnswerMap => {
  try {
    if (typeof raw === "string") return JSON.parse(raw) as AnswerMap;
    if (raw) return raw as AnswerMap;
  } catch (error) {
    console.error("Gagal parse jawaban siswa", error);
  }
  return {};
};

export const isAnswered = (answer: AnswerValue | undefined | null): boolean =>
  answer !== undefined && answer !== null && answer !== "";

/** Kunci jawaban menjodohkan tersimpan sebagai JSON; gagal parse = tanpa pasangan. */
export const parseMatchPairs = (correctAnswer: string): MatchPair[] => {
  try {
    return JSON.parse(correctAnswer) as MatchPair[];
  } catch (error) {
    console.error("Gagal parse kunci menjodohkan", error);
    return [];
  }
};
