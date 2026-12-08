import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import type { AnswersMap, ClientQuestion, OptionMC } from "@/types/ruang-ujian";

type ChoiceAnswerProps = {
  question: ClientQuestion;
  answers: AnswersMap;
  /** Pilihan diacak: huruf mengikuti urutan tampil, bukan id opsi. */
  letterByPosition: boolean;
  onSelect: (questionId: string, value: string, isComplex: boolean) => void;
};

/** Pilihan ganda (biasa: bulat, kompleks: kotak). */
export default function ChoiceAnswer({
  question,
  answers,
  letterByPosition,
  onSelect,
}: ChoiceAnswerProps) {
  const isComplex = question.type === "MULTIPLE_CHOICE_COMPLEX";
  const answer = answers[question.id];

  return (
    <>
      {(question.options as OptionMC[]).map((opt, optIndex) => {
        const isSelected = isComplex
          ? ((answer as string[]) || []).includes(opt.id)
          : answer === opt.id;

        return (
          <button
            key={opt.id}
            onClick={() => onSelect(question.id, opt.id, isComplex)}
            className={`w-full flex items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border-2 transition-all text-left ${
              isSelected ? "border-blue-600 bg-blue-50 shadow-sm" : "border-gray-100 hover:border-blue-200"
            }`}
          >
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center font-bold text-xs sm:text-sm border-2 ${
                isComplex ? "rounded-md" : "rounded-full"
              } ${
                isSelected
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "border-gray-200 text-gray-400"
              }`}
            >
              {letterByPosition ? String.fromCharCode(65 + optIndex) : opt.id}
            </div>
            <div className="flex-1 min-w-0 pointer-events-none mt-0.5 max-w-full overflow-x-auto whitespace-pre-wrap wrap-break-words">
              <RichTextReadOnly key={`${question.id}-${opt.id}`} content={opt.text} />
            </div>
          </button>
        );
      })}
    </>
  );
}
