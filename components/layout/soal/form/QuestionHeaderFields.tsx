import type { QuestionType } from "@/types/question";

type QuestionHeaderFieldsProps = {
  questionType: QuestionType;
  onTypeChange: (type: QuestionType) => void;
  typeLocked: boolean;
  score: number;
  onScoreChange: (score: number) => void;
  matchingTotal: number;
};

/** Jenis soal dan bobot nilai (menjodohkan: bobot dijumlah otomatis dari poin pasangan). */
export default function QuestionHeaderFields({
  questionType,
  onTypeChange,
  typeLocked,
  score,
  onScoreChange,
  matchingTotal,
}: QuestionHeaderFieldsProps) {
  const isMatching = questionType === "MATCHING";

  return (
    <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row gap-4">
      <div className="flex-1">
        <label className="text-sm font-bold text-gray-800 block mb-2">Jenis Soal</label>
        <select
          value={questionType}
          onChange={(e) => onTypeChange(e.target.value as QuestionType)}
          disabled={typeLocked}
          className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-blue-500 focus:border-blue-500 font-medium text-blue-700 shadow-sm disabled:bg-gray-100 disabled:text-gray-500"
        >
          <option value="MULTIPLE_CHOICE">Pilihan Ganda</option>
          <option value="MULTIPLE_CHOICE_COMPLEX">Pilihan Ganda Kompleks</option>
          <option value="TRUE_FALSE">Benar / Salah</option>
          <option value="MATCHING">Menjodohkan</option>
          <option value="ESSAY">Esai</option>
        </select>
      </div>

      <div className="w-full md:w-48">
        <label className="text-sm font-bold text-gray-800 block mb-2">
          {isMatching ? "Total Skor (Otomatis)" : "Bobot Nilai"}
        </label>
        {isMatching ? (
          <input
            type="number"
            readOnly
            value={matchingTotal}
            title="Dijumlahkan otomatis dari poin pasangan"
            className="w-full px-4 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-sm font-bold text-gray-500 text-center shadow-sm cursor-not-allowed"
          />
        ) : (
          <input
            type="number"
            min="1"
            value={score}
            onChange={(e) => onScoreChange(Number(e.target.value))}
            className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:ring-blue-500 focus:border-blue-500 font-bold text-gray-800 text-center shadow-sm"
          />
        )}
        <p className="mt-1.5 text-xs text-gray-500 leading-snug">
          Total bobot <b>semua soal maksimal 100</b>
        </p>
      </div>
    </div>
  );
}
