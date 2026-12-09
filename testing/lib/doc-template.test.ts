import { describe, test, expect } from "vitest";
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
} from "docx";
import fs from "node:fs";
import PizZip from "pizzip";
import {
  BLANK_SIGNATURE,
  inspectTemplate,
  looksLikeDocx,
  renderTemplate,
} from "@/lib/doc-template";
import { REPLACEMENT_KEY, customFieldsOf, resolveSupervisorName } from "@/lib/doc-fields";
import {
  generateAttendanceCode,
  isValidSignature,
  makeAttendanceQrPayload,
  parseAttendanceInput,
} from "@/lib/attendance-code";

const cell = (text: string) =>
  new TableCell({ children: [new Paragraph({ children: [new TextRun(text)] })] });

const makeTemplate = async (): Promise<Buffer> =>
  Packer.toBuffer(
    new Document({
      sections: [
        {
          children: [
            new Paragraph("{{NAMA_SEKOLAH}} - {{MAPEL}}"),
            new Table({
              rows: [
                new TableRow({ children: [cell("No"), cell("Nama"), cell("TTD")] }),
                new TableRow({
                  children: [cell("{{#SISWA}}{{NO}}"), cell("{{NAMA}}"), cell("{{%TTD}}{{/SISWA}}")],
                }),
              ],
            }),
            new Paragraph("Kejadian: {{KEJADIAN}}"),
          ],
        },
      ],
    }),
  );

const documentXml = (buffer: Buffer) =>
  new PizZip(buffer).file("word/document.xml")!.asText();

describe("template Word", () => {
  test("mendeteksi penanda: nilai, perulangan, gambar, dan kolom isian pengawas", async () => {
    const tags = inspectTemplate(await makeTemplate());
    const byName = Object.fromEntries(tags.map((t) => [t.name, t.kind]));
    expect(byName).toMatchObject({
      NAMA_SEKOLAH: "value",
      MAPEL: "value",
      SISWA: "loop",
      TTD: "image",
      NAMA: "value",
      KEJADIAN: "value",
    });
    expect(customFieldsOf(tags).map((t) => t.name)).toEqual(["KEJADIAN"]);
  });

  test("render: baris siswa diulang, tanda tangan jadi gambar, teks panjang tampil", async () => {
    const out = renderTemplate(await makeTemplate(), {
      NAMA_SEKOLAH: "SMA 1",
      MAPEL: "PKn",
      KEJADIAN: "Aman terkendali",
      SISWA: [
        { NO: 1, NAMA: "Budi", TTD: BLANK_SIGNATURE },
        { NO: 2, NAMA: "Ani", TTD: BLANK_SIGNATURE },
      ],
    });
    const xml = documentXml(out);
    expect(xml).toContain("SMA 1");
    expect(xml).toContain("Aman terkendali");
    expect(xml).toContain("Budi");
    expect(xml).toContain("Ani");
    expect(xml.match(/<w:drawing>/g)?.length).toBe(2);
    expect(xml).not.toContain("{{");
  });

  test("penanda tanpa data jadi kosong, tidak merusak dokumen", async () => {
    const out = renderTemplate(await makeTemplate(), { SISWA: [] });
    expect(documentXml(out)).not.toContain("{{");
  });

  test("file bukan docx ditolak", () => {
    expect(looksLikeDocx(Buffer.from("%PDF-1.4 ..."))).toBe(false);
    expect(() => inspectTemplate(Buffer.from("bukan zip"))).toThrow();
  });
});

describe("kode absen & tanda tangan", () => {
  test("kode 6 karakter tanpa huruf membingungkan, bolak-balik lewat QR", () => {
    const code = generateAttendanceCode();
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(parseAttendanceInput(makeAttendanceQrPayload(code))).toBe(code);
    expect(parseAttendanceInput(` ${code.toLowerCase()} `)).toBe(code);
  });

  test("input tidak valid ditolak (termasuk QR kartu login)", () => {
    for (const bad of ["", "ABC", "UJIIN1:tokenQrUji1234567890abcd", "ABCDE0", null, 5]) {
      expect(parseAttendanceInput(bad)).toBeNull();
    }
  });

  test("tanda tangan: PNG wajar diterima; kosong/format salah/terlalu besar ditolak", () => {
    const body = "iVBORw0KGgo" + "A".repeat(2000);
    expect(isValidSignature(`data:image/png;base64,${body}`)).toBe(true);
    expect(isValidSignature(BLANK_SIGNATURE)).toBe(false); // 1x1 kosong, terlalu kecil
    expect(isValidSignature("data:image/jpeg;base64," + body)).toBe(false);
    expect(isValidSignature("data:image/png;base64,<script>")).toBe(false);
    expect(isValidSignature("data:image/png;base64,iVBORw0KGgo" + "A".repeat(500_000))).toBe(false);
    expect(isValidSignature(42)).toBe(false);
  });
});

describe("template contoh (public/templates)", () => {
  const read = (name: string) => fs.readFileSync(`public/templates/${name}.docx`);

  test("berita acara: kolom isian pengawas terdeteksi, data server tidak", () => {
    const custom = customFieldsOf(inspectTemplate(read("contoh-berita-acara"))).map((t) => t.name);
    expect(custom.sort()).toEqual(
      ["CATATAN", "JUMLAH_BLANKO_ABSEN", "JUMLAH_BLANKO_BA", "NIP_PENGAWAS"].sort(),
    );
  });

  test("daftar hadir: format zig-zag, semua penanda dikenal sistem", () => {
    const tags = inspectTemplate(read("contoh-daftar-hadir"));
    const names = tags.map((t) => t.name);
    expect(names).toEqual(expect.arrayContaining(["SISWA", "TTD_GANJIL", "TTD_GENAP", "NO_GANJIL", "NO_GENAP"]));
    // NIP_PENGAWAS diisi dari isian berita acara; selain itu tidak ada penanda asing
    expect(customFieldsOf(tags).map((t) => t.name)).toEqual(["NIP_PENGAWAS"]);
  });

  test("daftar hadir terisi: ganjil/genap, tanpa sisa penanda", () => {
    const blank = BLANK_SIGNATURE;
    const rows = [1, 2, 3].map((n) => ({
      NO: n,
      NAMA: `Siswa ${n}`,
      NO_GANJIL: n % 2 ? String(n) : "",
      NO_GENAP: n % 2 ? "" : String(n),
      TTD_GANJIL: blank,
      TTD_GENAP: blank,
    }));
    const xml = documentXml(renderTemplate(read("contoh-daftar-hadir"), { SISWA: rows }));
    expect(xml).toContain("Siswa 3");
    expect(xml).not.toContain("{{");
    expect(xml.match(/<w:drawing>/g)?.length).toBe(6);
  });
});

describe("pengawas pengganti", () => {
  test("pengganti dipakai bila diisi, selain itu pengawas utama", () => {
    expect(resolveSupervisorName("Budi", "")).toBe("Budi");
    expect(resolveSupervisorName("Budi", "   ")).toBe("Budi");
    expect(resolveSupervisorName("Budi", undefined)).toBe("Budi");
    expect(resolveSupervisorName("Budi", " Siti, S.Pd ")).toBe("Siti, S.Pd");
    expect(resolveSupervisorName(null, "")).toBe("");
  });

  test("kunci pengganti bukan kolom isian template", async () => {
    const tags = inspectTemplate(
      await Packer.toBuffer(
        new Document({ sections: [{ children: [new Paragraph(`{{${REPLACEMENT_KEY}}} {{CATATAN}}`)] }] }),
      ),
    );
    expect(customFieldsOf(tags).map((t) => t.name)).toEqual(["CATATAN"]);
  });
});

describe("signatureSize", () => {
  const png = (w: number, h: number) => {
    const b = Buffer.alloc(33);
    b.write("\x89PNG\r\n\x1a\n", 0, "latin1");
    b.writeUInt32BE(w, 16);
    b.writeUInt32BE(h, 20);
    return b;
  };

  test("tanda tangan pengawas lebih besar dari siswa", async () => {
    const { signatureSize } = await import("@/lib/doc-template");
    const sup = signatureSize(png(480, 180), "TTD_PENGAWAS");
    const stu = signatureSize(png(480, 180), "TTD_GANJIL");
    expect(sup[0]).toBeGreaterThan(stu[0]);
    expect(stu[0]).toBeGreaterThan(80);
  });
  test("rasio asli dipertahankan", async () => {
    const { signatureSize } = await import("@/lib/doc-template");
    const [w, h] = signatureSize(png(480, 180), "TTD");
    expect(w / h).toBeCloseTo(480 / 180, 1);
  });
  test("gambar kosong 1x1 memakai kotak penuh", async () => {
    const { signatureSize } = await import("@/lib/doc-template");
    expect(signatureSize(png(1, 1), "TTD")).toEqual([118, 44]);
  });
});
