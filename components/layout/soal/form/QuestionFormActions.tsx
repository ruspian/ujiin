import { Edit3, Save, XCircle } from "lucide-react";

type QuestionFormActionsProps = {
  isLoading: boolean;
  isEditing: boolean;
  onCancel: () => void;
};

/** Tombol batal dan simpan/update soal. */
export default function QuestionFormActions({
  isLoading,
  isEditing,
  onCancel,
}: QuestionFormActionsProps) {
  return (
    <div className="p-5 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 rounded-b-2xl">
      <button
        type="button"
        onClick={onCancel}
        className="px-6 py-2.5 text-sm font-bold text-gray-600 bg-white border border-gray-300 hover:bg-gray-100 rounded-xl transition-colors flex items-center gap-2"
      >
        <XCircle size={18} /> Batal
      </button>
      <button
        type="submit"
        disabled={isLoading}
        className="px-6 py-2.5 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors flex items-center gap-2 shadow-sm"
      >
        {isEditing ? (
          <>
            <Edit3 size={18} /> Update Soal
          </>
        ) : (
          <>
            <Save size={18} /> Simpan Soal
          </>
        )}
      </button>
    </div>
  );
}
