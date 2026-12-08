import { AlertTriangle, ArrowRight, GraduationCap, Users } from "lucide-react";
import type { PromotionAction } from "@/lib/kenaikan-kelas-form";
import type { ClassItem } from "@/types/kenaikan-kelas";

const SELECT_CLASS =
  "block w-full rounded-xl border-gray-300 bg-gray-50 px-3 py-2.5 text-sm transition-colors focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500";
const ACTION_BASE =
  "p-3 rounded-xl border font-semibold text-xs flex flex-col items-center gap-2 transition-all";
const ACTION_IDLE = "border-gray-200 bg-white text-gray-600 hover:bg-gray-50";

type PromotionConfigPanelProps = {
  classes: ClassItem[];
  classAsal: string;
  onClassAsalChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  classTujuan: string;
  onClassTujuanChange: (id: string) => void;
  actionType: PromotionAction;
  onActionChange: (action: PromotionAction) => void;
  isFinalLevel: boolean;
  tujuanActiveCount: number;
  selectedCount: number;
  onSubmit: () => void;
};

/** Langkah 1: kelas asal, aksi (naik/lulus), kelas tujuan. */
export default function PromotionConfigPanel({
  classes,
  classAsal,
  onClassAsalChange,
  classTujuan,
  onClassTujuanChange,
  actionType,
  onActionChange,
  isFinalLevel,
  tujuanActiveCount,
  selectedCount,
  onSubmit,
}: PromotionConfigPanelProps) {
  const isPromotion = actionType === "NAIK_KELAS";

  return (
    <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5 h-fit">
      <h3 className="font-bold text-gray-900 text-md flex items-center gap-2">
        <ArrowRight size={18} className="text-teal-600" /> Langkah 1: Konfigurasi
      </h3>

      <div className="space-y-1">
        <label className="text-xs font-bold text-gray-500">Kelas Asal</label>
        <select value={classAsal} onChange={onClassAsalChange} className={SELECT_CLASS}>
          <option value="">Pilih Kelas Asal</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Kelas {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-bold text-gray-500 block">Aksi Transisi</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onActionChange("NAIK_KELAS")}
            className={`${ACTION_BASE} ${
              isPromotion
                ? "border-teal-500 bg-teal-50 text-teal-700 ring-2 ring-teal-500"
                : ACTION_IDLE
            }`}
          >
            <Users size={18} /> Naik Kelas
          </button>
          <button
            type="button"
            onClick={() => onActionChange("LULUS")}
            className={`${ACTION_BASE} ${
              !isPromotion
                ? "border-rose-500 bg-rose-50 text-rose-700 ring-2 ring-rose-500"
                : ACTION_IDLE
            }`}
          >
            <GraduationCap size={18} /> Lulus
          </button>
        </div>
      </div>

      {isPromotion && (
        <div className="space-y-1 animate-in fade-in duration-200">
          <label className="text-xs font-bold text-gray-500">Kelas Tujuan</label>
          <select
            value={classTujuan}
            onChange={(e) => onClassTujuanChange(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="">Pilih Kelas Tujuan</option>
            {classes
              .filter((c) => c.id !== classAsal)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  Kelas {c.name}
                </option>
              ))}
          </select>
          {tujuanActiveCount > 0 && (
            <p className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs font-medium text-amber-800">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              Kelas tujuan masih berisi {tujuanActiveCount} siswa aktif. Pastikan kelas tertinggi
              sudah diluluskan lebih dulu agar siswa lama dan baru tidak tercampur.
            </p>
          )}
        </div>
      )}

      {isFinalLevel && (
        <p className="flex items-start gap-1.5 rounded-lg border border-rose-200 bg-rose-50 p-2 text-xs font-medium text-rose-800">
          <GraduationCap size={14} className="mt-0.5 shrink-0" />
          Ini kelas tingkat akhir. Siswa yang diluluskan tidak dihapus: data dan riwayat nilainya
          tetap tersimpan, hanya tidak bisa login dan tidak tampil di kelas aktif.
        </p>
      )}

      <hr className="border-gray-100" />

      <button
        type="button"
        disabled={selectedCount === 0}
        onClick={onSubmit}
        className={`w-full rounded-xl py-3 text-sm font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 ${
          isPromotion ? "bg-teal-600 hover:bg-teal-700" : "bg-rose-600 hover:bg-rose-700"
        }`}
      >
        {isPromotion ? "Proses Kenaikan Kelas" : "Proses Kelulusan Siswa"}
      </button>
    </div>
  );
}
