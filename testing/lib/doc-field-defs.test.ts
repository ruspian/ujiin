import { describe, expect, it } from "vitest";
import {
  keyFromLabel,
  mergeFormFields,
  missingRequired,
  normalizeFieldValue,
  validateFieldInput,
  type FormField,
} from "@/lib/doc-field-defs";

describe("keyFromLabel", () => {
  it("huruf besar dengan garis bawah", () => {
    expect(keyFromLabel("Kondisi ruang")).toBe("KONDISI_RUANG");
    expect(keyFromLabel("  Jumlah   soal & lembar! ")).toBe("JUMLAH_SOAL_LEMBAR");
  });
  it("membuang aksen", () => {
    expect(keyFromLabel("Pengawas Tambahan é")).toBe("PENGAWAS_TAMBAHAN_E");
  });
});

describe("validateFieldInput", () => {
  const base = { kind: "TEXT" as const, options: [] };
  it("menolak label kosong dan awalan angka", () => {
    expect(validateFieldInput({ ...base, label: "  " })).not.toBeNull();
    expect(validateFieldInput({ ...base, label: "1 Catatan" })).not.toBeNull();
  });
  it("menolak nama yang dipakai sistem", () => {
    expect(validateFieldInput({ ...base, label: "Jumlah hadir" })).toMatch(/dipakai sistem/);
    expect(validateFieldInput({ ...base, label: "nama" })).toMatch(/dipakai sistem/);
  });
  it("pilihan butuh minimal dua opsi", () => {
    expect(validateFieldInput({ label: "Kondisi", kind: "CHOICE", options: ["A"] })).not.toBeNull();
    expect(validateFieldInput({ label: "Kondisi", kind: "CHOICE", options: ["A", "B"] })).toBeNull();
  });
});

describe("mergeFormFields", () => {
  const defined = [
    { key: "KONDISI", label: "Kondisi", kind: "CHOICE" as const, options: ["A", "B"], required: true },
  ];
  it("kolom admin dulu, lalu penanda terdeteksi yang belum didefinisikan", () => {
    const merged = mergeFormFields(defined, ["CATATAN_KHUSUS", "KONDISI", "CATATAN_KHUSUS"]);
    expect(merged.map((f) => f.name)).toEqual(["KONDISI", "CATATAN_KHUSUS"]);
    expect(merged[0].defined).toBe(true);
    expect(merged[1]).toMatchObject({ defined: false, kind: "LONGTEXT" });
  });
  it("ya/tidak memakai pilihan tetap", () => {
    const [f] = mergeFormFields(
      [{ key: "ADA", label: "Ada", kind: "YESNO", options: [], required: false }],
      [],
    );
    expect(f.options).toEqual(["Ya", "Tidak"]);
  });
});

describe("normalizeFieldValue & missingRequired", () => {
  const field = (over: Partial<FormField>): FormField => ({
    name: "X",
    label: "X",
    kind: "TEXT",
    options: [],
    required: false,
    defined: true,
    ...over,
  });
  it("angka hanya karakter numerik", () => {
    expect(normalizeFieldValue(field({ kind: "NUMBER" }), "12 lembar")).toBe("12");
  });
  it("pilihan di luar opsi dikosongkan", () => {
    const f = field({ kind: "CHOICE", options: ["A", "B"] });
    expect(normalizeFieldValue(f, "A")).toBe("A");
    expect(normalizeFieldValue(f, "Z")).toBe("");
  });
  it("mendaftar kolom wajib yang kosong", () => {
    const fields = [field({ name: "A", label: "Kolom A", required: true }), field({ name: "B" })];
    expect(missingRequired(fields, { A: "  ", B: "" })).toEqual(["Kolom A"]);
    expect(missingRequired(fields, { A: "ok" })).toEqual([]);
  });
});
