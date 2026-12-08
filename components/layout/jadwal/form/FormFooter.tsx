import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";

type FormFooterProps = {
  step: number;
  isLoading: boolean;
  isEditing: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
};

/** Tombol navigasi langkah dan simpan. */
export default function FormFooter({
  step,
  isLoading,
  isEditing,
  onPrev,
  onNext,
  onSubmit,
}: FormFooterProps) {
  return (
    <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center rounded-b-2xl">
      {step === 2 ? (
        <button
          onClick={onPrev}
          disabled={isLoading}
          className="px-5 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50 shadow-sm"
        >
          <ChevronLeft size={16} /> Kembali
        </button>
      ) : (
        <div></div>
      )}

      {step === 1 ? (
        <button
          onClick={onNext}
          className="px-6 py-2.5 text-sm font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors flex items-center gap-2 shadow-sm"
        >
          Selanjutnya <ChevronRight size={16} />
        </button>
      ) : (
        <button
          onClick={onSubmit}
          disabled={isLoading}
          className="px-6 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-colors flex items-center gap-2 shadow-sm"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />{" "}
              Menyimpan...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <CheckCircle2 size={16} />{" "}
              {isEditing ? "Update Jadwal Ujian" : "Simpan Jadwal Ujian"}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
