import type { JadwalFormValues } from "@/lib/jadwal-form";

type OptionKey = "randomizeQuestions" | "shuffleOptions" | "showResult";

const OPTIONS: { key: OptionKey; label: string; hint?: string }[] = [
  { key: "randomizeQuestions", label: "Acak Urutan Soal" },
  {
    key: "shuffleOptions",
    label: "Acak Urutan Pilihan Jawaban",
    hint: "Jangan diaktifkan bila ada soal berbunyi 'pilihan A dan B benar' atau opsi 'semua jawaban benar'.",
  },
  { key: "showResult", label: "Tampilkan Nilai Selesai Ujian" },
];

type ExamOptionsProps = {
  values: JadwalFormValues;
  onChange: (key: OptionKey, checked: boolean) => void;
};

/** Pengaturan acak soal/pilihan dan tampil nilai. */
export default function ExamOptions({ values, onChange }: ExamOptionsProps) {
  return (
    <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-wrap gap-6 mt-4">
      {OPTIONS.map(({ key, label, hint }) => (
        <label key={key} className="flex items-center gap-2.5 cursor-pointer" title={hint}>
          <input
            type="checkbox"
            checked={values[key]}
            onChange={(e) => onChange(key, e.target.checked)}
            className="w-4 h-4 text-teal-600 bg-white border-gray-300 rounded focus:ring-teal-500"
          />
          <span className="text-sm font-semibold text-gray-800">{label}</span>
        </label>
      ))}
    </div>
  );
}
