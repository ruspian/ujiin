import { CheckCircle2 } from "lucide-react";
import type { JadwalFormProps } from "@/types/exam";

type ClassPickerStepProps = {
  title: string;
  classes: JadwalFormProps["classes"];
  selectedClasses: string[];
  onToggle: (id: string) => void;
};

/** Langkah 2: centang kelas peserta. */
export default function ClassPickerStep({
  title,
  classes,
  selectedClasses,
  onToggle,
}: ClassPickerStepProps) {
  return (
    <div className="animate-in slide-in-from-right-4 duration-200">
      <p className="mb-3 rounded-lg bg-gray-50 px-3 py-2 text-sm font-bold text-gray-800 border border-gray-200">
        Judul: {title || "-"}
      </p>
      <p className="text-sm font-medium text-gray-500 mb-4">
        Centang kelas mana saja yang akan mengikuti jadwal ujian ini. <br />
        <span className="text-teal-600 font-bold">
          *Sistem akan otomatis memilih soal yang sesuai dengan kelas dan mata pelajaran ini.
        </span>
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-100 overflow-y-auto pr-2">
        {classes.map((cls) => {
          const checked = selectedClasses.includes(cls.id);
          return (
            <label
              key={cls.id}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${checked ? "border-teal-500 bg-teal-50 shadow-sm" : "border-gray-200 hover:border-teal-300 bg-gray-50/50"}`}
            >
              <input
                type="checkbox"
                className="hidden"
                checked={checked}
                onChange={() => onToggle(cls.id)}
              />
              <div
                className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${checked ? "bg-teal-500 text-white" : "bg-white border border-gray-300"}`}
              >
                {checked && <CheckCircle2 size={14} />}
              </div>
              <span className="font-bold text-gray-800">{cls.name}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
