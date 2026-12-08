import { Loader2, Save } from "lucide-react";
import type { FormField } from "@/lib/doc-field-defs";
import type { BeritaAcaraFormState } from "@/types/berita-acara";

const INPUT_CLASS =
  "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600";

type MinutesFormSectionProps = {
  form: BeritaAcaraFormState | null;
  values: Record<string, string>;
  onValueChange: (key: string, value: string) => void;
  onValueReset: (key: string) => void;
  saving: boolean;
  disabled: boolean;
  onSave: () => void;
};

type FieldControlProps = { field: FormField; value: string; onChange: (value: string) => void };

/** Kontrol isian sesuai jenis kolom (teks, angka, pilihan, ya/tidak). */
function FieldControl({ field, value, onChange }: FieldControlProps) {
  if (field.kind === "LONGTEXT") {
    return (
      <textarea
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={INPUT_CLASS}
      />
    );
  }
  if (field.kind === "CHOICE" || field.kind === "YESNO") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} className={INPUT_CLASS}>
        <option value="">Pilih...</option>
        {field.options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      value={value}
      inputMode={field.kind === "NUMBER" ? "numeric" : undefined}
      onChange={(e) => onChange(e.target.value)}
      className={INPUT_CLASS}
    />
  );
}

/** Kolom isian berita acara (dibaca dari template yang aktif). */
export default function MinutesFormSection({
  form,
  values,
  onValueChange,
  onValueReset,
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
            Kolom bertanda &quot;otomatis&quot; terisi dari data sistem dan boleh diedit bila kenyataan
            di lapangan berbeda. Kolom lain diisi manual.
          </p>
          {form.autoFields.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              {form.autoFields.map((f) => {
                const edited = values[f.name] !== undefined && values[f.name] !== f.auto;
                return (
                  <label key={f.name}>
                    <span className="mb-1 flex items-center justify-between gap-2 text-sm font-semibold text-gray-700">
                      {f.label}
                      {edited ? (
                        <span className="flex items-center gap-2 text-xs font-medium">
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-700">
                            diubah manual
                          </span>
                          <button
                            type="button"
                            onClick={() => onValueReset(f.name)}
                            className="text-teal-600 hover:underline"
                          >
                            kembalikan
                          </button>
                        </span>
                      ) : (
                        <span className="rounded bg-teal-50 px-1.5 py-0.5 text-xs font-medium text-teal-700">
                          otomatis
                        </span>
                      )}
                    </span>
                    <input
                      value={values[f.name] ?? f.auto}
                      onChange={(e) => onValueChange(f.name, e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </label>
                );
              })}
            </div>
          )}
          {form.fields.length === 0 && form.autoFields.length === 0 && (
            <p className="text-sm text-gray-500">Template ini tidak punya kolom isian tambahan.</p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {form.fields.map((field) => (
              <label
                key={field.name}
                className={field.kind === "LONGTEXT" ? "md:col-span-2" : ""}
              >
                <span className="mb-1 block text-sm font-semibold text-gray-700">
                  {field.label}
                  {field.required && <span className="text-red-500"> *</span>}
                </span>
                <FieldControl
                  field={field}
                  value={values[field.name] ?? ""}
                  onChange={(v) => onValueChange(field.name, v)}
                />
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
