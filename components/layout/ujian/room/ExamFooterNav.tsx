import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";

type ExamFooterNavProps = {
  isFirst: boolean;
  isLast: boolean;
  isSubmitting: boolean;
  onPrev: () => void;
  onNext: () => void;
  onFinish: () => void;
};

/** Tombol soal sebelumnya / berikutnya; di soal terakhir menjadi Selesai Ujian. */
export default function ExamFooterNav({
  isFirst,
  isLast,
  isSubmitting,
  onPrev,
  onNext,
  onFinish,
}: ExamFooterNavProps) {
  return (
    <div className="p-3 sm:p-4 border-t border-gray-200 bg-white flex justify-between items-center shrink-0 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] z-10">
      <button
        disabled={isFirst}
        onClick={onPrev}
        className="flex items-center gap-1 sm:gap-2 px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl font-bold text-xs sm:text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-20 transition-colors"
      >
        <ChevronLeft size={18} /> <span className="hidden sm:inline">Soal Sebelumnya</span>
      </button>

      {isLast ? (
        <button
          onClick={onFinish}
          disabled={isSubmitting}
          className="flex items-center gap-2 px-6 py-2.5 sm:py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          {isSubmitting ? "Memproses..." : "Selesai Ujian"} <CheckCircle2 size={18} />
        </button>
      ) : (
        <button
          onClick={onNext}
          className="flex items-center gap-2 px-6 py-2.5 sm:py-3 bg-blue-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-blue-200 hover:bg-blue-700 transition-colors"
        >
          Soal Berikutnya <ChevronRight size={18} />
        </button>
      )}
    </div>
  );
}
