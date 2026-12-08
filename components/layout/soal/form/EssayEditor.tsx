import RichTextEditor from "@/components/layout/shared/RichTextEditor";

type EssayEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

/** Kunci jawaban / rubrik soal esai. */
export default function EssayEditor({ value, onChange }: EssayEditorProps) {
  return (
    <div className="space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <label className="text-sm font-bold text-gray-800">
        Kunci Jawaban / Rubrik <span className="text-red-500">*</span>
      </label>
      <RichTextEditor content={value} onChange={onChange} />
      <p className="text-xs text-gray-500">Ditampilkan ke guru saat proses koreksi manual.</p>
    </div>
  );
}
