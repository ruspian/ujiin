import { Loader2, Save } from "lucide-react";
import { humanizeField, isLongField } from "@/lib/doc-fields";
import type { BeritaAcaraFormState } from "@/types/berita-acara";

const INPUT_CLASS =
  "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600";

type MinutesFormSectionProps = {
  form: BeritaAcaraFormState | null;
  values: Record<string, string>;
  onValueChange: (key: string, value: string) => void;
  saving: boolean;
  disabled: boolean;
  onSave: () => void;
};

/** Kolom isian berita acara (dibaca dari template yang aktif). */
export default function MinutesFormSection({
  form,
  values,
  onValueChange,
  saving,
  disabled,
  onSave,
}: MinutesFormSectionProps) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">Berita Acara</h2>
      {!form ? (
        <p className="mt-4 text-sm text-gray-500">Memuat...</p>
      ) : !form.hasBeritaAcaraTemplate ? (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Admin belum mengaktifkan template berita acara.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-gray-500">
            Data ujian (mata pelajaran, waktu, jumlah hadir, dll.) terisi otomatis. Lengkapi kolom
            di bawah.
          </p>
          {form.fields.length === 0 && (
            <p className="text-sm text-gray-500">Template ini tidak punya kolom isian tambahan.</p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {form.fields.map((name) => (
              <label key={name} className={isLongField(name) ? "md:col-span-2" : ""}>
                <span className="mb-1 block text-sm font-semibold text-gray-700">
                  {humanizeField(name)}
                </span>
                {isLongField(name) ? (
                  <textarea
                    rows={4}
                    value={values[name] ?? ""}
                    onChange={(e) => onValueChange(name, e.target.value)}
                    className={INPUT_CLASS}
                  />
                ) : (
                  <input
                    value={values[name] ?? ""}
                    onChange={(e) => onValueChange(name, e.target.value)}
                    className={INPUT_CLASS}
                  />
                )}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-2">
            <button type="button" onClick={onSave} disabled={disabled} className="btn btn-secondary">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              Simpan isian
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
