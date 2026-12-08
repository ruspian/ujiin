import type { AnswersMap, ClientQuestion } from "@/types/ruang-ujian";

const CHOICES = ["BENAR", "SALAH"] as const;

const selectedStyle = (opt: (typeof CHOICES)[number]) =>
  opt === "BENAR"
    ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md"
    : "border-red-500 bg-red-50 text-red-700 shadow-md";

type TrueFalseAnswerProps = {
  question: ClientQuestion;
  answers: AnswersMap;
  onSelect: (questionId: string, value: string, isComplex: boolean) => void;
};

export default function TrueFalseAnswer({ question, answers, onSelect }: TrueFalseAnswerProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      {CHOICES.map((opt) => {
        const isSelected = answers[question.id] === opt;
        return (
          <button
            key={opt}
            onClick={() => onSelect(question.id, opt, false)}
            className={`py-4 rounded-2xl border-2 font-bold text-lg transition-all ${
              isSelected
                ? selectedStyle(opt)
                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
