import { Loader2, Save } from "lucide-react";
import SignaturePad from "@/components/layout/shared/SignaturePad";
import { REPLACEMENT_KEY, SIGNATURE_KEY } from "@/lib/doc-fields";
import type { BeritaAcaraFormState } from "@/types/berita-acara";

type SupervisorSectionProps = {
  form: BeritaAcaraFormState;
  values: Record<string, string>;
  onValueChange: (key: string, value: string) => void;
  replaced: boolean;
  onReplacedChange: (checked: boolean) => void;
  signing: boolean;
  onSigningChange: (signing: boolean) => void;
  onSignatureApplied: (png: string) => void;
  saving: boolean;
  disabled: boolean;
  onSave: () => void;
};

/** Pengawas utama/pengganti dan tanda tangannya. */
export default function SupervisorSection({
  form,
  values,
  onValueChange,
  replaced,
  onReplacedChange,
  signing,
  onSigningChange,
  onSignatureApplied,
  saving,
  disabled,
  onSave,
}: SupervisorSectionProps) {
  const signature = values[SIGNATURE_KEY];

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">Pengawas</h2>
      <p className="mt-2 text-sm text-gray-600">
        Pengawas utama: <span className="font-bold text-gray-900">{form.supervisorName || "-"}</span>
      </p>
      <label className="mt-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
        <input
          type="checkbox"
          checked={replaced}
          onChange={(e) => onReplacedChange(e.target.checked)}
          className="h-4 w-4 accent-teal-600"
        />
        Pengawas utama berhalangan, digantikan pengawas pengganti
      </label>
      {replaced && (
        <label className="mt-3 block">
          <span className="mb-1 block text-sm font-semibold text-gray-700">
            Nama pengawas pengganti
          </span>
          <input
            value={values[REPLACEMENT_KEY] ?? ""}
            onChange={(e) => onValueChange(REPLACEMENT_KEY, e.target.value)}
            maxLength={100}
            placeholder="Nama lengkap beserta gelar"
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600 md:max-w-md"
          />
          <span className="mt-1 block text-xs text-gray-400">
            Nama ini dipakai di berita acara dan daftar hadir. Jangan lupa isi NIP pengganti di
            kolom NIP.
          </span>
        </label>
      )}
      <div className="mt-4">
        <span className="mb-1 block text-sm font-semibold text-gray-700">Tanda tangan pengawas</span>
        {signature && !signing ? (
          <div className="flex flex-wrap items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={signature}
              alt="Tanda tangan pengawas"
              className="h-20 rounded-lg border border-gray-200 bg-white"
            />
            <button type="button" onClick={() => onSigningChange(true)} className="btn btn-secondary">
              Ganti
            </button>
            <button
              type="button"
              onClick={() => onValueChange(SIGNATURE_KEY, "")}
              className="btn btn-secondary"
            >
              Hapus
            </button>
          </div>
        ) : signing ? (
          <div className="md:max-w-md">
            <SignaturePad
              submitLabel="Pakai tanda tangan ini"
              onCancel={() => onSigningChange(false)}
              onSubmit={onSignatureApplied}
            />
          </div>
        ) : (
          <button type="button" onClick={() => onSigningChange(true)} className="btn btn-secondary">
            Tanda tangan
          </button>
        )}
        <span className="mt-1 block text-xs text-gray-400">
          Muncul di berita acara dan daftar hadir bila templatenya memakai {"{{%TTD_PENGAWAS}}"}.
          Klik Simpan setelah menandatangani.
        </span>
      </div>
      <button type="button" onClick={onSave} disabled={disabled} className="btn btn-secondary mt-4">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        Simpan
      </button>
    </section>
  );
}
