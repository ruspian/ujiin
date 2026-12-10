import { AlertTriangle, HelpCircle, Loader2, Wifi } from "lucide-react";

type SubmittingOverlayProps = {
  isUnstable: boolean;
  isNative: boolean;
};

/** Layar "mengumpulkan jawaban" selama submit berjalan (jawaban aman di HP bila jaringan jelek). */
export function SubmittingOverlay({ isUnstable, isNative }: SubmittingOverlayProps) {
  return (
    <div className="fixed inset-0 z-150 flex items-center justify-center bg-white/90 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl border border-gray-100">
        <Loader2 size={40} className="mx-auto mb-4 animate-spin text-blue-600" />
        <h2 className="text-lg font-bold text-gray-900 mb-2">Mengumpulkan jawaban...</h2>
        <p className="text-sm text-gray-500">
          {isUnstable
            ? "Jaringan sedang tidak stabil. Jawaban Anda aman di HP ini dan akan dikirim ulang otomatis. Jangan tutup halaman ini."
            : "Mohon tunggu sebentar."}
        </p>
        {isNative && isUnstable && (
          <button
            type="button"
            onClick={() => window.UjiinNative?.openWifiSettings?.()}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            <Wifi size={18} /> Hubungkan ke WiFi
          </button>
        )}
      </div>
    </div>
  );
}

type ConfirmSubmitModalProps = {
  /** Jumlah soal yang belum dijawab. */
  unanswered: number;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmSubmitModal({ unanswered, onCancel, onConfirm }: ConfirmSubmitModalProps) {
  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md animate-in fade-in zoom-in-95 rounded-2xl bg-white p-6 shadow-2xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-600 mb-4">
          <HelpCircle size={32} />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Kumpulkan Jawaban?</h2>
        {unanswered > 0 && (
          <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm font-bold text-amber-800">
            {unanswered} soal belum dijawab.
          </p>
        )}
        <p className="text-sm text-gray-500 mb-6">
          Apakah Anda yakin ingin menyelesaikan ujian ini? Anda <b>tidak bisa</b> mengubah jawaban
          lagi setelah ini.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors"
          >
            Ya, Kumpulkan
          </button>
        </div>
      </div>
    </div>
  );
}

export type ViolationInfo = { jenis: string; count: number; isKicked: boolean };

type ViolationModalProps = {
  violation: ViolationInfo;
  maxViolations: number;
  onDismiss: () => void;
  onLeave: () => void;
};

/** Peringatan pelanggaran; setelah batas maksimum ujian dibatalkan. */
export function ViolationModal({ violation, maxViolations, onDismiss, onLeave }: ViolationModalProps) {
  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center bg-red-950/80 p-4 backdrop-blur-md">
      <div className="w-full max-w-md animate-in zoom-in rounded-2xl bg-white p-8 shadow-2xl text-center border-4 border-red-500">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-red-600 mb-4 ring-8 ring-red-50">
          <AlertTriangle size={40} />
        </div>

        {violation.isKicked ? (
          <>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Ujian Dibatalkan!</h2>
            <p className="text-gray-600 font-medium mb-6">
              Anda telah melakukan pelanggaran berat sebanyak{" "}
              <span className="font-bold text-red-600">{maxViolations} kali</span>.
            </p>
            <button
              onClick={onLeave}
              className="w-full py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-200"
            >
              Kembali ke Dashboard
            </button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-1">Peringatan Kecurangan!</h2>
            <p className="text-sm text-red-600 font-bold mb-4">
              Pelanggaran ke: {violation.count} dari {maxViolations}
            </p>
            <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100 text-left">
              <p className="text-xs text-gray-500 font-bold mb-1">Aktivitas Terdeteksi:</p>
              <p className="text-sm font-semibold text-gray-800">{violation.jenis}</p>
            </div>
            <button
              onClick={onDismiss}
              className="w-full py-3.5 bg-gray-900 text-white font-bold rounded-xl hover:bg-black transition-colors"
            >
              Saya Mengerti & Lanjutkan Ujian
            </button>
          </>
        )}
      </div>
    </div>
  );
}
