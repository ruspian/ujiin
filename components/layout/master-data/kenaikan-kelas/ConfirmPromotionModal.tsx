import { HelpCircle, Loader2, X } from "lucide-react";
import type { PromotionAction } from "@/lib/kenaikan-kelas-form";

type ConfirmPromotionModalProps = {
  actionType: PromotionAction;
  selectedCount: number;
  targetClassName?: string;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Dialog konfirmasi sebelum siswa dinaikkan / diluluskan. */
export default function ConfirmPromotionModal({
  actionType,
  selectedCount,
  targetClassName,
  isSubmitting,
  onCancel,
  onConfirm,
}: ConfirmPromotionModalProps) {
  const isPromotion = actionType === "NAIK_KELAS";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md animate-in zoom-in-95 duration-200 rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-gray-200">
        <div className="mb-4 flex items-start justify-between">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-full ${
              isPromotion ? "bg-teal-100 text-teal-600" : "bg-rose-100 text-rose-600"
            }`}
          >
            <HelpCircle size={28} />
          </div>
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Konfirmasi {isPromotion ? "Kenaikan Kelas" : "Kelulusan"}
        </h2>

        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
          Anda akan memproses <strong className="text-gray-900">{selectedCount} siswa</strong>{" "}
          {isPromotion ? (
            <>
              untuk dinaikkan ke{" "}
              <strong className="text-teal-600">Kelas {targetClassName}</strong>.
            </>
          ) : (
            <>
              menjadi <strong className="text-rose-600">Alumni (Lulus)</strong>.
            </>
          )}{" "}
          Pastikan data sudah benar sebelum melanjutkan.
        </p>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition-all disabled:opacity-50 ${
              isPromotion ? "bg-teal-600 hover:bg-teal-700" : "bg-rose-600 hover:bg-rose-700"
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Memproses...
              </>
            ) : (
              "Ya, Proses Sekarang"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
