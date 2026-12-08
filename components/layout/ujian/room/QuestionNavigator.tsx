import { LayoutGrid, X } from "lucide-react";
import { hasAnswer } from "@/lib/exam-room";
import type { AnswersMap, ClientQuestion } from "@/types/ruang-ujian";

type NavigatorProps = {
  questions: ClientQuestion[];
  answers: AnswersMap;
  currentIndex: number;
  onGo: (index: number) => void;
};

/** Daftar nomor soal di sisi kanan (layar lebar). */
export function DesktopQuestionNavigator({ questions, answers, currentIndex, onGo }: NavigatorProps) {
  return (
    <div className="w-80 bg-white border-l border-gray-200 p-6 hidden lg:flex flex-col h-full shrink-0 shadow-lg z-10">
      <h3 className="text-sm font-bold text-gray-900 tracking-tighter mb-6 flex items-center gap-2">
        <LayoutGrid size={18} className="text-blue-600" /> Daftar Soal
      </h3>

      <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-2 custom-scrollbar">
        {questions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => onGo(i)}
            className={`h-11 rounded-xl text-xs font-bold transition-all flex items-center justify-center border-2 ${
              currentIndex === i
                ? "border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-200"
                : hasAnswer(answers[q.id])
                  ? "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-100"
                  : "border-gray-100 text-gray-400 hover:border-gray-300 bg-gray-50"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

type MobileNavigatorProps = NavigatorProps & { onClose: () => void };

/** Lembar nomor soal dari bawah (HP). */
export function MobileQuestionNavigator({
  questions,
  answers,
  currentIndex,
  onGo,
  onClose,
}: MobileNavigatorProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 bg-white border-t rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.15)] p-5 z-90 transition-transform duration-300 lg:hidden translate-y-0">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-sm">Pilih Nomor Soal</h3>
        <button onClick={onClose} className="p-2 bg-gray-100 rounded-full hover:bg-gray-200">
          <X size={16} />
        </button>
      </div>
      <div className="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-[40vh] overflow-y-auto custom-scrollbar pb-2">
        {questions.map((q, i) => (
          <button
            key={q.id}
            onClick={() => {
              onGo(i);
              onClose();
            }}
            className={`aspect-square rounded-lg text-xs font-bold flex items-center justify-center border-2 ${
              currentIndex === i
                ? "border-blue-600 bg-blue-600 text-white"
                : hasAnswer(answers[q.id])
                  ? "bg-emerald-500 border-emerald-500 text-white"
                  : "border-gray-200 text-gray-400"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
