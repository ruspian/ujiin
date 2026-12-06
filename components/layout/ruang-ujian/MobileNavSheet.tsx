import { X } from "lucide-react";
import { isAnswered } from "@/lib/exam-answers";
import type { AnswersMap } from "@/types/ruang-ujian";

type Props = {
  questions: { id: string }[];
  answers: AnswersMap;
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
};

/** Lembar bawah di HP: pilih nomor soal. */
export function MobileNavSheet({
  questions,
  answers,
  currentIndex,
  onSelect,
  onClose,
}: Props) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 bg-white border-t rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.15)] p-5 z-90 transition-transform duration-300 lg:hidden translate-y-0"
    >
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-sm">Pilih Nomor Soal</h3>
        <button
          onClick={onClose}
          className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"
        >
          <X size={16} />
        </button>
      </div>
      <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-[40vh] overflow-y-auto custom-scrollbar pb-2">
        {questions.map((q, i) => {
          const answered = isAnswered(answers[q.id]);
          return (
            <button
              key={q.id}
              onClick={() => {
                onSelect(i);
                onClose();
              }}
              className={`aspect-square rounded-lg text-xs font-bold flex items-center justify-center border-2 ${
                currentIndex === i
                  ? "border-blue-600 bg-blue-600 text-white"
                  : answered
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "border-gray-200 text-gray-400"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
