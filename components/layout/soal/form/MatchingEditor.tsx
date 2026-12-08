import { Plus, Trash2 } from "lucide-react";
import RichTextEditor from "@/components/layout/shared/RichTextEditor";
import type { MatchingPair } from "@/lib/question-form";

type MatchingEditorProps = {
  pairs: MatchingPair[];
  canRemove: boolean;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onUpdate: (index: number, patch: Partial<MatchingPair>) => void;
};

/** Daftar pasangan premis-jawaban beserta poin tiap pasangan. */
export default function MatchingEditor({
  pairs,
  canRemove,
  onAdd,
  onRemove,
  onUpdate,
}: MatchingEditorProps) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <label className="text-sm font-bold text-gray-800 block">Daftar Pasangan Menjodohkan</label>

      <div className="space-y-4">
        {pairs.map((pair, index) => (
          <div
            key={index}
            className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-4 relative shadow-sm"
          >
            <div className="flex justify-between items-center border-b border-gray-200 pb-2">
              <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2.5 py-1 rounded-lg">
                Pasangan #{index + 1}
              </span>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-600">Poin:</span>
                  <input
                    type="number"
                    min="1"
                    value={pair.point}
                    onChange={(e) => onUpdate(index, { point: Number(e.target.value) })}
                    className="w-16 px-2 py-1 rounded-lg border border-gray-300 text-sm text-center font-bold text-gray-800 bg-white focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  disabled={!canRemove}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-30 transition-colors"
                  title="Hapus pasangan ini"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-gray-500 block">Premis</span>
                <RichTextEditor
                  content={pair.left}
                  onChange={(val) => onUpdate(index, { left: val })}
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-xs font-bold text-gray-500 block">Jawaban</span>
                <RichTextEditor
                  content={pair.right}
                  onChange={(val) => onUpdate(index, { right: val })}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="w-full py-3 flex items-center justify-center gap-2 text-sm font-bold text-blue-600 border-2 border-dashed border-blue-200 rounded-2xl bg-blue-50/30 hover:bg-blue-50 transition-colors"
      >
        <Plus size={16} /> Tambah Pasangan Menjodohkan Baru
      </button>
    </div>
  );
}
