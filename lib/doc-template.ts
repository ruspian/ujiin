import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import ImageModule from "docxtemplater-image-module-free";

/** Penanda template memakai kurung kurawal ganda: {{NAMA}}. */
const DELIMITERS = { start: "{{", end: "}}" } as const;
const TAG_PATTERN = /\{\{\s*([#/%^]?)\s*([A-Za-z0-9_]+)\s*\}\}/g;

export const MAX_TEMPLATE_BYTES = 3 * 1024 * 1024;

/** PNG 1x1 transparan: pengganti tanda tangan siswa yang belum absen. */
export const BLANK_SIGNATURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

export type TemplateTagKind = "value" | "loop" | "image";
export type TemplateTag = { name: string; kind: TemplateTagKind };

export type TemplateData = Record<string, unknown>;

const dataUrlToBuffer = (value: unknown): Buffer => {
  const text = typeof value === "string" ? value : "";
  const base64 = text.replace(/^data:image\/\w+;base64,/, "");
  return Buffer.from(base64 || BLANK_SIGNATURE.split(",")[1], "base64");
};

const createEngine = (buffer: Buffer) => {
  const zip = new PizZip(buffer);
  const images = new ImageModule({
    centered: false,
    getImage: dataUrlToBuffer,
    getSize: () => [96, 40],
  });
  return new Docxtemplater(zip, {
    modules: [images],
    delimiters: DELIMITERS,
    paragraphLoop: true,
    linebreaks: true,
    // penanda yang tidak punya data tidak merusak dokumen
    nullGetter: () => "",
  });
};

/** Pesan galat docxtemplater dibuat ramah: sebut penanda yang bermasalah. */
export function describeTemplateError(error: unknown): string {
  const e = error as {
    properties?: { errors?: { properties?: { explanation?: string } }[] };
    message?: string;
  };
  const first = e?.properties?.errors?.[0]?.properties?.explanation;
  return (
    first ??
    e?.message ??
    "Template tidak bisa dibaca. Pastikan file .docx dan penanda ditulis seperti {{NAMA}}."
  );
}

/** Memeriksa file .docx dan mengembalikan daftar penanda yang dipakai di dalamnya. */
export function inspectTemplate(buffer: Buffer): TemplateTag[] {
  const engine = createEngine(buffer); // melempar bila bukan docx / penanda rusak
  const text = engine.getFullText();
  const found = new Map<string, TemplateTagKind>();

  for (const match of text.matchAll(TAG_PATTERN)) {
    const marker = match[1];
    const name = match[2].toUpperCase();
    if (marker === "/") continue;
    if (marker === "#" || marker === "^") found.set(name, "loop");
    else if (marker === "%") found.set(name, "image");
    else if (!found.has(name)) found.set(name, "value");
  }
  return [...found.entries()].map(([name, kind]) => ({ name, kind }));
}

/** Isi template dengan data. Hasilnya berkas .docx. */
export function renderTemplate(buffer: Buffer, data: TemplateData): Buffer {
  const engine = createEngine(buffer);
  engine.render(data);
  return engine.getZip().generate({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
}

/** Awal berkas docx (zip) harus "PK". Pemeriksaan murah sebelum diurai. */
export const looksLikeDocx = (buffer: Buffer): boolean =>
  buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
