import type { QuestionType } from "@prisma/client";
import type { ExcelRow, MatchingOption, MultipleChoiceOption } from "@/types/question";

export type ParsedExcelQuestion = {
  type: QuestionType;
  score: number;
  /** HTML soal (teks Excel dibungkus <p>). */
  text: string;
  options: MultipleChoiceOption[] | MatchingOption;
  correctAnswer: string;
};

const DEFAULT_SCORE = 10;
const DEFAULT_MATCHING_POINT = 5;
const OPTION_COLUMNS = ["Opsi_A", "Opsi_B", "Opsi_C", "Opsi_D", "Opsi_E"] as const;
const TRUE_FALSE_ALIASES = ["TRUE_FALSE", "BENAR_SALAH", "BENAR SALAH"];

const parseTypeColumn = (raw: unknown): QuestionType => {
  const tipe = String(raw || "").toUpperCase().trim();
  if (tipe === "ESSAY") return "ESSAY";
  if (TRUE_FALSE_ALIASES.includes(tipe)) return "TRUE_FALSE";
  if (tipe === "MATCHING") return "MATCHING";
  if (tipe === "MULTIPLE_CHOICE_COMPLEX") return "MULTIPLE_CHOICE_COMPLEX";
  return "MULTIPLE_CHOICE";
};

/** Pilihan A-E yang kolomnya terisi. */
const parseChoiceOptions = (row: ExcelRow): MultipleChoiceOption[] =>
  OPTION_COLUMNS.flatMap((column, index) =>
    row[column] ? [{ id: "ABCDE"[index], text: String(row[column]) }] : [],
  );

type Pair = { left: string; right: string; point: number };

/** Sel menjodohkan berformat "premis|jawaban" atau "premis|jawaban|poin". */
const parsePair = (value: string | number | undefined): Pair | null => {
  if (!value) return null;
  const parts = String(value).split("|");
  if (parts.length < 2) return null;
  const point = parts.length === 3 ? Number(parts[2].trim()) || DEFAULT_MATCHING_POINT : DEFAULT_MATCHING_POINT;
  return { left: parts[0].trim(), right: parts[1].trim(), point };
};

/** Ubah satu baris Excel menjadi data soal siap simpan. */
export const parseExcelQuestion = (
  row: ExcelRow,
  random: () => number = Math.random,
): ParsedExcelQuestion => {
  const type = parseTypeColumn(row.Tipe_Soal);
  const text = `<p>${row.Teks_Soal}</p>`;
  const baseScore = Number(row.Skor) || DEFAULT_SCORE;
  const key = String(row.Kunci_Jawaban || "").trim().toUpperCase();

  if (type === "MATCHING") {
    const pairs = OPTION_COLUMNS.map((column) => parsePair(row[column])).filter(
      (pair): pair is Pair => pair !== null,
    );
    return {
      type,
      text,
      score: pairs.reduce((sum, pair) => sum + pair.point, 0),
      options: {
        left: pairs.map((p) => p.left),
        right: pairs.map((p) => p.right).sort(() => random() - 0.5),
      },
      correctAnswer: JSON.stringify(pairs),
    };
  }

  if (type === "ESSAY") {
    return { type, text, score: baseScore, options: [], correctAnswer: key };
  }

  if (type === "TRUE_FALSE") {
    return {
      type,
      text,
      score: baseScore,
      options: [],
      correctAnswer: key === "SALAH" ? "SALAH" : "BENAR",
    };
  }

  return { type, text, score: baseScore, options: parseChoiceOptions(row), correctAnswer: key };
};
