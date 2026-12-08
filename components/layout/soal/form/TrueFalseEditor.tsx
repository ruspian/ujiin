import { CheckCircle2, X } from "lucide-react";
import type { TrueFalseAnswer } from "@/lib/question-form";

const CHOICE_BASE =
  "flex-1 py-2.5 px-4 rounded-xl border-2 font-bold text-sm transition-all flex items-center justify-center gap-2";

type TrueFalseEditorProps = {
  value: TrueFalseAnswer;
  onChange: (value: TrueFalseAnswer) => void;
};

/** Kunci jawaban soal benar/salah. */
export default function TrueFalseEditor({ value, onChange }: TrueFalseEditorProps) {
  const isTrue = value === "BENAR";
  const isFalse = value === "SALAH";

  return (
    <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <label className="text-sm font-bold text-gray-800">
        Kunci Jawaban<span className="text-red-500">*</span>
      </label>

      <div className="flex gap-3 max-w-md">
        <button
          type="button"
          onClick={() => onChange("BENAR")}
          className={`${CHOICE_BASE} ${
            isTrue
              ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm"
              : "border-gray-200 bg-white text-gray-500 hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-600"
          }`}
        >
          <CheckCircle2 size={18} className={isTrue ? "text-emerald-500" : "text-gray-400"} />
          BENAR
        </button>

        <button
          type="button"
          onClick={() => onChange("SALAH")}
          className={`${CHOICE_BASE} ${
            isFalse
              ? "border-red-500 bg-red-50 text-red-700 shadow-sm"
              : "border-gray-200 bg-white text-gray-500 hover:border-red-200 hover:bg-red-50/50 hover:text-red-600"
          }`}
        >
          <X size={18} className={isFalse ? "text-red-500" : "text-gray-400"} />
          SALAH
        </button>
      </div>

      <p className="text-xs text-gray-500">
        Sistem otomatis memberikan poin jika siswa memilih jawaban yang sama dengan pilihan di atas.
      </p>
    </div>
  );
}
