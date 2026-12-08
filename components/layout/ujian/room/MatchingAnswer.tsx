import { CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import type { AnswersMap, ClientQuestion, OptionMatching } from "@/types/ruang-ujian";

type MatchingAnswerProps = {
  question: ClientQuestion;
  answers: AnswersMap;
  /** Premis kiri yang sedang dipilih untuk dipasangkan. */
  activeLeft: string | null;
  onActiveLeftChange: (left: string | null) => void;
  onMatch: (questionId: string, left: string, right: string) => void;
  onRemoveMatch: (questionId: string, left: string) => void;
};

const leftCardClass = (isActive: boolean, isAnswered: boolean) =>
  isActive
    ? "border-blue-600 bg-blue-50 ring-2 sm:ring-4 ring-blue-100 cursor-pointer"
    : isAnswered
      ? "border-emerald-500 bg-emerald-50 opacity-90"
      : "border-gray-200 bg-white hover:border-blue-300 cursor-pointer";

const rightButtonClass = (isUsed: boolean, hasActiveLeft: boolean) =>
  isUsed
    ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-50"
    : hasActiveLeft
      ? "bg-white border-blue-400 text-blue-600 hover:bg-blue-600 hover:text-white cursor-pointer animate-pulse"
      : "bg-white border-gray-200 text-gray-600";

/** Menjodohkan: pilih premis kiri, lalu pasangkan dengan jawaban kanan. */
export default function MatchingAnswer({
  question,
  answers,
  activeLeft,
  onActiveLeftChange,
  onMatch,
  onRemoveMatch,
}: MatchingAnswerProps) {
  const options = question.options as unknown as OptionMatching;
  const currentMatches = (answers[question.id] as Record<string, string>) || {};

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 bg-gray-50 p-4 sm:p-6 rounded-2xl sm:rounded-2xl border border-gray-200">
      <div className="space-y-2 sm:space-y-3">
        <p className="text-xs font-bold text-gray-400 sm:mb-2">1. Pilih Kiri</p>
        {options.left.map((l, i) => {
          const isAnswered = !!currentMatches[l];
          const isActive = activeLeft === l;
          return (
            <div
              key={i}
              onClick={() => !isAnswered && onActiveLeftChange(isActive ? null : l)}
              className={`p-3 sm:p-4 border-2 rounded-xl shadow-sm transition-all flex flex-col gap-2 text-left ${leftCardClass(isActive, isAnswered)}`}
            >
              <div className="flex justify-between items-start gap-2">
                <div className="flex-1 min-w-0 text-xs sm:text-sm font-bold text-gray-700">
                  <RichTextReadOnly content={l} />
                </div>
                {isAnswered && (
                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                )}
              </div>

              {isAnswered && (
                <div className="mt-2 pt-2 border-t border-emerald-200/50 flex flex-col gap-1.5">
                  <div className="flex items-start gap-2 text-emerald-700 font-bold bg-emerald-100/50 p-2 rounded text-xs sm:text-xs">
                    <span className="shrink-0 mt-0.5">➔</span>
                    <div className="flex-1 min-w-0 font-medium">
                      <RichTextReadOnly content={currentMatches[l]} />
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveMatch(question.id, l);
                    }}
                    className="self-end p-1 bg-red-50 text-red-500 hover:bg-red-100 rounded-md transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="space-y-2 sm:space-y-3 mt-4 sm:mt-0">
        <p className="text-xs font-bold text-gray-400 sm:mb-2">2. Pasangkan Kanan</p>
        {options.right.map((r, i) => {
          const isUsed = Object.values(currentMatches).includes(r);
          return (
            <button
              key={i}
              disabled={isUsed}
              onClick={() => {
                if (!activeLeft) return toast.warning("Klik opsi Kiri dulu!");
                onMatch(question.id, activeLeft, r);
              }}
              className={`w-full p-3 sm:p-4 border-2 rounded-xl shadow-sm text-left flex items-center transition-all ${rightButtonClass(isUsed, !!activeLeft)}`}
            >
              <div className="flex-1 min-w-0 text-xs sm:text-sm font-bold pointer-events-none">
                <RichTextReadOnly content={r} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
