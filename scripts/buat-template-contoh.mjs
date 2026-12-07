// Membuat template Word contoh (format ASAS) ke public/templates/.
// Jalankan: node scripts/buat-template-contoh.mjs
// Admin bisa mengunduh contoh ini, mengubahnya di Word, lalu mengunggahnya kembali.
import fs from "node:fs";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TabStopType,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";

const FONT = "Times New Roman";
const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER };

const run = (text, o = {}) => new TextRun({ text, font: FONT, size: 22, ...o });
const para = (children, o = {}) =>
  new Paragraph({
    children: typeof children === "string" ? [run(children)] : children,
    spacing: { after: 60, line: 300 },
    ...o,
  });
const center = (text, o = {}) =>
  para([run(text, { bold: true, ...o })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } });

const logo = fs.readFileSync(new URL("./logo-sekolah.png", import.meta.url));

const kop = () => [
  new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { ...NO_BORDERS, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 16, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              new Paragraph({
                children: [new ImageRun({ type: "png", data: logo, transformation: { width: 80, height: 68 } })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 84, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              center("YAYASAN SALAFIYAH SYAFI’IYAH", { size: 32 }),
              center("SMKS SALAFIYAH SYAFI’IYAH", { size: 36 }),
              para(
                [
                  run("Jl. KH. Abdul Ghofir Newawi Desa Banuroja Kec. Randangan Kab. Pohuwato Prov. Gorontalo", {
                    bold: true,
                    italics: true,
                    size: 17,
                  }),
                ],
                { alignment: AlignmentType.CENTER, spacing: { before: 60, after: 0 } },
              ),
            ],
          }),
        ],
      }),
    ],
  }),
  new Paragraph({
    children: [],
    border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: "000000", space: 1 } },
    spacing: { after: 160 },
  }),
];

// ----------------------------------------------------------------- BERITA ACARA
const tab = { tabStops: [{ type: TabStopType.LEFT, position: 3900 }] };
const signTab = { tabStops: [{ type: TabStopType.LEFT, position: 2700 }] };
const labelLine = (label, value) =>
  para([run(`${label}\t: ${value}`)], { indent: { left: 567 }, ...tab });

// Tabel tanpa garis (label | : | isi): rapi di Word maupun di pratinjau PDF aplikasi
const labelTable = (rows, widths = [3600, 250, 4400]) =>
  new Table({
    width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA },
    columnWidths: widths,
    indent: { size: 567, type: WidthType.DXA },
    borders: { ...NO_BORDERS, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
    rows: rows.map(([label, value]) =>
      new TableRow({
        children: [label, ":", value].map((text, i) =>
          new TableCell({
            width: { size: widths[i], type: WidthType.DXA },
            borders: NO_BORDERS,
            children: [para([run(text)], { spacing: { after: 40, line: 280 } })],
          }),
        ),
      }),
    ),
  });

const beritaAcara = new Document({
  sections: [
    {
      properties: { page: { margin: { top: 720, bottom: 720, left: 1134, right: 1134 } } },
      children: [
        ...kop(),
        center("BERITA ACARA"),
        center("PENYELENGGARAAN ASESMEN SUMATIF AKHIR SEMESTER (ASAS)"),
        para([run("TAHUN AJARAN {{TAHUN_AJARAN}}", { bold: true })], { alignment: AlignmentType.CENTER, spacing: { after: 200 } }),

        para("Pada hari ini {{HARI}}  Tanggal {{TGL}}  Bulan {{BULAN}}  Tahun {{TAHUN}}", { alignment: AlignmentType.JUSTIFIED }),
        para(
          "a.  Telah diselenggarakan Asesmen Sumatif Akhir Semester (ASAS) berbasis online dari pukul {{WAKTU_MULAI}} sampai dengan pukul {{WAKTU_SELESAI}}",
          { indent: { left: 567, hanging: 567 }, alignment: AlignmentType.JUSTIFIED },
        ),
        labelTable([
          ["Pada Sekolah", "{{NAMA_SEKOLAH}}"],
          ["Ruang", "{{RUANG}}"],
          ["Jumlah Peserta Seharusnya", "{{JUMLAH_PESERTA}} orang"],
          ["Jumlah Peserta yang Tidak Hadir", "{{JUMLAH_TIDAK_HADIR}} orang"],
          ["Jumlah Peserta yang Hadir", "{{JUMLAH_HADIR}} orang"],
        ]),
        para(
          "b.  Telah dimulai Asesmen Sumatif Akhir Semester (ASAS) menggunakan perangkat komputer/laptop atau telepon seluler dengan sistem ujian berbasis komputer untuk Mata Pelajaran {{MAPEL}} di ruang {{RUANG}}, yang berisi Lembar Blanko Berita Acara {{JUMLAH_BLANKO_BA}} eksemplar, dan Blanko Daftar Hadir sebanyak {{JUMLAH_BLANKO_ABSEN}} eksemplar.",
          { indent: { left: 567, hanging: 567 }, alignment: AlignmentType.JUSTIFIED, spacing: { before: 120, after: 60, line: 300 } },
        ),
        para("c.  Catatan selama pelaksanaan Asesmen Sumatif Akhir Semester (ASAS) berlangsung **) :", {
          indent: { left: 567, hanging: 567 },
          spacing: { before: 120, after: 60 },
        }),
        para("{{CATATAN}}", { indent: { left: 567 }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 240, line: 300 } }),

        para("Berita acara ini dibuat dengan sesungguhnya.", { indent: { left: 567 }, spacing: { after: 240 } }),
        para("Yang membuat berita acara", { indent: { left: 4800 }, spacing: { after: 60 } }),
        para("Pengawas:", { indent: { left: 567 }, spacing: { after: 120 } }),
        labelTable(
          [
            ["1.  Tanda tangan", "{{%TTD_PENGAWAS}}"],
            ["2.  N a m a", "{{PENGAWAS}}"],
            ["3.  N I P", "{{NIP_PENGAWAS}}"],
          ],
          [2400, 250, 5600],
        ),
        para("", { spacing: { after: 160 } }),

        para("*)\tDiisi dengan ujian mata pelajaran pada waktu itu.", { indent: { left: 567, hanging: 567 }, spacing: { after: 20 } }),
        para("**)\tDiisi apabila terjadi antara lain hal-hal sebagai berikut :", { indent: { left: 567, hanging: 567 }, spacing: { after: 20 } }),
        para("1.  Ketidaksesuaian jumlah siswa yang hadir ( alasan ketidakhadiran )", { indent: { left: 1000 }, spacing: { after: 20 } }),
        para("2.  Pelanggaran tata tertib oleh peserta ujian, dan lain-lain.", { indent: { left: 1000 } }),
      ],
    },
  ],
});

// ------------------------------------------------------------------ DAFTAR HADIR
const cell = (children, o = {}) =>
  new TableCell({ children, verticalAlign: VerticalAlign.CENTER, margins: { left: 100, right: 60 }, ...o });
const line = (text, o = {}) => new Paragraph({ children: [run(text, o)], spacing: { after: 0 } });
const small = (text) => new Paragraph({ children: [run(text, { size: 14 })], spacing: { after: 0 } });
const infoRow = (a, b, c, d) =>
  new TableRow({
    children: [
      new TableCell({ borders: NO_BORDERS, width: { size: 50, type: WidthType.PERCENTAGE }, children: [line(`${a}\t: ${b}`)] }),
      new TableCell({ borders: NO_BORDERS, width: { size: 50, type: WidthType.PERCENTAGE }, children: [line(`${c}\t: ${d}`)] }),
    ],
  });

const rowHeight = { value: 520, rule: HeightRule.ATLEAST };
const attendanceTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [700, 3600, 2350, 2350],
  rows: [
    new TableRow({
      height: { value: 420, rule: HeightRule.ATLEAST },
      children: [
        cell([new Paragraph({ children: [run("NO", { bold: true })], alignment: AlignmentType.CENTER })]),
        cell([new Paragraph({ children: [run("NAMA PESERTA", { bold: true })], alignment: AlignmentType.CENTER })]),
        cell([new Paragraph({ children: [run("TANDA TANGAN PESERTA", { bold: true })], alignment: AlignmentType.CENTER })], { columnSpan: 2 }),
      ],
    }),
    new TableRow({
      height: rowHeight,
      cantSplit: true,
      children: [
        cell([new Paragraph({ children: [run("{{#SISWA}}{{NO}}")], alignment: AlignmentType.CENTER })]),
        cell([line("{{NAMA}}")]),
        cell([small("{{NO_GANJIL}}"), line("{{%TTD_GANJIL}}")]),
        cell([small("{{NO_GENAP}}"), line("{{%TTD_GENAP}}{{/SISWA}}")]),
      ],
    }),
  ],
});

const signBlock = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  borders: { ...NO_BORDERS, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
  rows: [
    new TableRow({
      children: [
        new TableCell({
          borders: NO_BORDERS,
          children: [line("Mengetahui,"), line("Kepala Sekolah"), line(""), line(""), line(""), line("INTON YAHYA, S.Pt.", { bold: true }), line("NIP. -")],
        }),
        new TableCell({
          borders: NO_BORDERS,
          children: [line("Banuroja, {{TANGGAL_LENGKAP}}"), line("Pengawas Bilik"), line("{{%TTD_PENGAWAS}}"), line(""), line(""), line("{{PENGAWAS}}", { bold: true }), line("NIP. {{NIP_PENGAWAS}}")],
        }),
      ],
    }),
  ],
});

const daftarHadir = new Document({
  sections: [
    {
      properties: { page: { margin: { top: 900, bottom: 900, left: 1134, right: 1134 } } },
      children: [
        center("DAFTAR HADIR PESERTA"),
        center("ASESMEN SUMATIF AKHIR SEMESTER"),
        new Paragraph({
          children: [run("TAHUN PELAJARAN {{TAHUN_AJARAN}}", { bold: true })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 240 },
        }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: { ...NO_BORDERS, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER },
          rows: [
            infoRow("Nama Sekolah", "{{NAMA_SEKOLAH}}", "Hari/Tanggal", "{{HARI}}, {{TANGGAL_LENGKAP}}"),
            infoRow("Kelas/Jurusan", "{{KELAS}}", "Mata Pelajaran", "{{MAPEL}}"),
          ],
        }),
        new Paragraph({ children: [], spacing: { after: 100 } }),
        attendanceTable,
        new Paragraph({ children: [], spacing: { after: 360 } }),
        signBlock,
      ],
    },
  ],
});

fs.writeFileSync("public/templates/contoh-berita-acara.docx", await Packer.toBuffer(beritaAcara));
fs.writeFileSync("public/templates/contoh-daftar-hadir.docx", await Packer.toBuffer(daftarHadir));
console.log("Template contoh dibuat di public/templates/");
