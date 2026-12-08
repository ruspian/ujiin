import { RESERVED_KEYS, humanizeField, isLongField } from "@/lib/doc-fields";

export type DocFieldKind = "TEXT" | "LONGTEXT" | "NUMBER" | "CHOICE" | "YESNO";

export const FIELD_KIND_LABELS: Record<DocFieldKind, string> = {
  TEXT: "Teks pendek",
  LONGTEXT: "Teks panjang",
  NUMBER: "Angka",
  CHOICE: "Pilihan",
  YESNO: "Ya / Tidak",
};

export const YES_NO_OPTIONS = ["Ya", "Tidak"];

/** Kolom isian yang tampil di form pengawas. */
export type FormField = {
  name: string;
  label: string;
  kind: DocFieldKind;
  options: string[];
  required: boolean;
  /** true bila dibuat admin; false bila hanya terdeteksi dari penanda di template. */
  defined: boolean;
};

export type DocFieldDef = {
  key: string;
  label: string;
  kind: DocFieldKind;
  options: string[];
  required: boolean;
};

const MAX_KEY = 40;
const MAX_OPTIONS = 12;

/** "Kondisi ruang" -> "KONDISI_RUANG" (huruf besar, angka, garis bawah). */
export const keyFromLabel = (label: string): string =>
  label
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, MAX_KEY);

/** Pesan galat bila isian kolom tidak sah; null bila sah. */
export const validateFieldInput = (input: {
  label: string;
  kind: DocFieldKind;
  options: string[];
}): string | null => {
  const key = keyFromLabel(input.label);
  if (!input.label.trim() || !key) return "Nama kolom wajib diisi (huruf atau angka).";
  if (/^[0-9]/.test(key)) return "Nama kolom tidak boleh diawali angka.";
  if (RESERVED_KEYS.has(key)) {
    return `Nama "${key}" sudah dipakai sistem. Ganti nama kolomnya.`;
  }
  if (input.kind === "CHOICE") {
    const opts = input.options.map((o) => o.trim()).filter(Boolean);
    if (opts.length < 2) return "Kolom pilihan butuh minimal 2 pilihan.";
    if (opts.length > MAX_OPTIONS) return `Maksimal ${MAX_OPTIONS} pilihan.`;
  }
  return null;
};

export const cleanOptions = (kind: DocFieldKind, options: string[]): string[] =>
  kind === "CHOICE"
    ? [...new Set(options.map((o) => o.trim()).filter(Boolean))].slice(0, MAX_OPTIONS)
    : [];

/**
 * Gabungan kolom buatan admin (berurutan) dan penanda custom yang terdeteksi
 * di template tapi belum didefinisikan (tetap muncul agar template lama jalan).
 */
export const mergeFormFields = (
  defined: (DocFieldDef & { sortOrder?: number })[],
  detectedNames: string[],
): FormField[] => {
  const fromAdmin: FormField[] = defined.map((d) => ({
    name: d.key,
    label: d.label,
    kind: d.kind,
    options: d.kind === "YESNO" ? YES_NO_OPTIONS : d.options,
    required: d.required,
    defined: true,
  }));
  const known = new Set(defined.map((d) => d.key));
  const fromTemplate: FormField[] = [...new Set(detectedNames)]
    .filter((n) => !known.has(n))
    .map((n) => ({
      name: n,
      label: humanizeField(n),
      kind: isLongField(n) ? "LONGTEXT" : "TEXT",
      options: [],
      required: false,
      defined: false,
    }));
  return [...fromAdmin, ...fromTemplate];
};

/** Nilai disesuaikan jenis kolomnya: angka hanya digit, pilihan harus salah satu opsi. */
export const normalizeFieldValue = (field: FormField, raw: string): string => {
  const text = raw.trim();
  if (field.kind === "NUMBER") return text.replace(/[^0-9.,-]/g, "");
  if (field.kind === "CHOICE" || field.kind === "YESNO") {
    return field.options.includes(text) ? text : "";
  }
  return raw;
};

/** Label kolom wajib yang masih kosong. */
export const missingRequired = (
  fields: FormField[],
  values: Record<string, unknown>,
): string[] =>
  fields
    .filter((f) => f.required && !String(values[f.name] ?? "").trim())
    .map((f) => f.label);
