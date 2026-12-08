"use client";

import { useState } from "react";
import { X, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { hapusHasilUjian } from "@/actions/exam";

type Props = {
  itemData: { id: string; title: string; attemptCount: number };
  onClose: () => void;
};

const CONFIRM_WORD = "HAPUS";

export default function HapusHasilUjianModal({ itemData, onClose }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmText, setConfirmText] = useState("");

  const canSubmit =
    confirmText.trim().toUpperCase() === CONFIRM_WORD && !isSubmitting;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const result = await hapusHasilUjian(itemData.id);
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan!",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-gray-200">
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertTriangle size={32} />
        </div>

        <h2 className="mb-2 text-center text-xl font-bold text-gray-900">
          Hapus Hasil Kerja Siswa?
        </h2>
        <p className="mb-4 text-center text-sm leading-relaxed text-gray-500">
          Semua jawaban dan nilai dari{" "}
          <span className="font-bold text-gray-900">
            {itemData.attemptCount} siswa
          </span>{" "}
          pada jadwal{" "}
          <span className="font-bold text-gray-900">{itemData.title}</span>{" "}
          akan dihapus permanen dan tidak bisa dikembalikan. Setelah itu
          jadwal bisa diedit (mapel, jenis ujian, soal) dan siswa bisa
          mengerjakan ulang.
        </p>

        <label className="mb-1 block text-xs font-semibold text-gray-600">
          Ketik <span className="font-mono">{CONFIRM_WORD}</span> untuk
          melanjutkan
        </label>
        <input
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          autoComplete="off"
          className="mb-5 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-red-500"
        />

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
          >
            {isSubmitting ? "Menghapus..." : "Hapus Hasil"}
          </button>
        </div>
      </div>
    </div>
  );
}
