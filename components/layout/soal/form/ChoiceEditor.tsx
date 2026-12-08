import { CheckCircle2 } from "lucide-react";
import RichTextEditor from "@/components/layout/shared/RichTextEditor";
import { OPTION_IDS, type OptionId, type OptionTexts } from "@/lib/question-form";

const KEY_BASE =
  "flex h-10 w-10 items-center justify-center rounded-xl font-bold text-lg transition-all shadow-sm";
const KEY_ON = "bg-green-500 text-white scale-105";
const KEY_OFF =
  "bg-gray-50 border border-gray-300 text-gray-500 hover:border-green-500 hover:text-green-600 hover:bg-white";

type ChoiceEditorProps = {
  /** Pilihan ganda biasa: satu kunci. Kompleks: banyak kunci. */
  complex: boolean;
  options: OptionTexts;
  onOptionChange: (id: OptionId, html: string) => void;
  correctSingle: string;
  onSelectSingle: (id: string) => void;
  correctMultiple: string[];
  onToggleMultiple: (id: string) => void;
};

/** Opsi A-E beserta penanda kunci jawaban. */
export default function ChoiceEditor({
  complex,
  options,
  onOptionChange,
  correctSingle,
  onSelectSingle,
  correctMultiple,
  onToggleMultiple,
}: ChoiceEditorProps) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex justify-between items-center">
        <label className="text-sm font-bold text-gray-800">Opsi Jawaban & Kunci</label>
        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
          Pilih kotak {complex ? "centang" : "hijau"} untuk mengatur Kunci Jawaban
        </span>
      </div>

      <div className="space-y-6">
        {OPTION_IDS.map((opt) => {
          const isChecked = complex ? correctMultiple.includes(opt) : correctSingle === opt;
          const keyClass = `${KEY_BASE} ${isChecked ? KEY_ON : KEY_OFF}`;

          return (
            <div
              key={opt}
              className={`flex flex-col sm:flex-row gap-4 p-4 rounded-2xl border transition-all ${
                isChecked
                  ? "border-green-500 bg-green-50/10 ring-1 ring-green-500 shadow-sm"
                  : "border-gray-200 bg-white"
              }`}
            >
              <div className="flex flex-col items-center sm:pt-2 shrink-0">
                {complex ? (
                  <label className={`${keyClass} cursor-pointer`}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleMultiple(opt)}
                      className="hidden"
                    />
                    {isChecked ? <CheckCircle2 size={20} /> : opt}
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectSingle(opt)}
                    className={keyClass}
                    title={`Set Pilihan ${opt} sebagai kunci jawaban`}
                  >
                    {isChecked ? <CheckCircle2 size={20} /> : opt}
                  </button>
                )}
                {isChecked && (
                  <span className="text-xs font-bold text-green-600 mt-1 text-center">Kunci</span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500">Isi Opsi {opt}</span>
                </div>
                <RichTextEditor content={options[opt]} onChange={(html) => onOptionChange(opt, html)} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
