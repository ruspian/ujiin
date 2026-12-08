import { describe, expect, it } from "vitest";
import { editableAutoFieldsOf } from "@/lib/doc-fields";

describe("editableAutoFieldsOf", () => {
  it("hanya penanda otomatis yang dipakai template", () => {
    const names = editableAutoFieldsOf([
      { name: "JUMLAH_HADIR", kind: "value" },
      { name: "KEJADIAN", kind: "value" },
      { name: "MAPEL", kind: "value" },
    ]).map((f) => f.name);
    expect(names).toEqual(["MAPEL", "JUMLAH_HADIR"]);
  });
  it("mengunci tanda tangan dan nama pengawas", () => {
    const names = editableAutoFieldsOf([
      { name: "TTD_PENGAWAS", kind: "image" },
      { name: "PENGAWAS", kind: "value" },
      { name: "PENGAWAS_UTAMA", kind: "value" },
    ]);
    expect(names).toEqual([]);
  });
});
