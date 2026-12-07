import { describe, test, expect } from "vitest";
import fs from "node:fs";
import PizZip from "pizzip";
import { renderTemplate, BLANK_SIGNATURE } from "@/lib/doc-template";
import { mergeDocx } from "@/lib/doc-merge";

const sample = {
  MAPEL: "IPA",
  PENGAWAS: "Pak Budi",
  TTD_PENGAWAS: BLANK_SIGNATURE,
  SISWA: [{ NO: "1", NAMA: "Siti Aminah", TTD: BLANK_SIGNATURE, TTD_GANJIL: BLANK_SIGNATURE, TTD_GENAP: BLANK_SIGNATURE }],
};

const textOf = (file: Buffer) =>
  new PizZip(file).file("word/document.xml")!.asText().replace(/<[^>]+>/g, " ");

describe("gabung berita acara + daftar hadir", () => {
  test("hasil memuat isi kedua dokumen", async () => {
    const report = renderTemplate(fs.readFileSync("public/templates/contoh-berita-acara.docx"), sample as never);
    const roster = renderTemplate(fs.readFileSync("public/templates/contoh-daftar-hadir.docx"), sample as never);
    const merged = await mergeDocx([report, roster]);
    const text = textOf(merged);
    expect(text).toContain("BERITA ACARA");
    expect(text).toContain("DAFTAR HADIR");
    expect(text).toContain("Siti Aminah");
    expect(text.indexOf("BERITA ACARA")).toBeLessThan(text.indexOf("DAFTAR HADIR"));
  });

  test("satu dokumen dikembalikan apa adanya", async () => {
    const one = Buffer.from("x");
    expect(await mergeDocx([one])).toBe(one);
  });
});
