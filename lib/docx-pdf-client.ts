/**
 * Mengubah berkas .docx (base64) menjadi PDF di browser: .docx dirender ke
 * halaman HTML (docx-preview), tiap halaman difoto (html2canvas) lalu disusun
 * jadi PDF (jsPDF). Tidak butuh LibreOffice di server, jadi jalan di Vercel.
 *
 * Hanya dipanggil dari komponen client (memakai DOM).
 */

const base64ToBuffer = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
};

export const triggerDownload = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
};

const RENDER_SCALE = 2;
const HOST_ATTR = "data-pdf-host";

/**
 * html2canvas tidak mengerti warna modern (oklch/lab) yang dipakai Tailwind v4
 * dan langsung error. Pada salinan dokumen, buang stylesheet halaman (hanya
 * gaya milik .docx yang dipertahankan) supaya tidak ada warna yang gagal dibaca.
 */
const stripPageStyles = (clonedDoc: Document) => {
  clonedDoc.querySelectorAll("link[rel='stylesheet'], style").forEach((node) => {
    if (!node.closest(`[${HOST_ATTR}]`)) node.remove();
  });
  const root = clonedDoc.documentElement;
  root.removeAttribute("class");
  root.style.cssText = "background:#fff;color:#000;";
  clonedDoc.body.removeAttribute("class");
  clonedDoc.body.style.cssText = "background:#fff;color:#000;";
};
const PT_TO_PX = 96 / 72;

/** Tinggi satu halaman (px): dari min-height halaman Word, atau rasio A4 bila tak terbaca. */
const pageHeightOf = (page: HTMLElement, width: number): number => {
  const minHeight = page.style.minHeight;
  const value = parseFloat(minHeight);
  if (value > 0) return Math.round(minHeight.endsWith("pt") ? value * PT_TO_PX : value);
  return Math.round(width * 1.4142);
};

/** Batas aman untuk memotong halaman: bawah baris tabel / paragraf (px dari atas halaman). */
const breakPoints = (page: HTMLElement): number[] => {
  const top = page.getBoundingClientRect().top;
  const edges = new Set<number>();
  page.querySelectorAll("tr, p, li").forEach((el) => {
    edges.add(Math.round(el.getBoundingClientRect().bottom - top));
  });
  return [...edges].sort((a, b) => a - b);
};

/** Potong di batas terakhir yang masih muat di halaman; bila tak ada, potong paksa. */
const pickBreak = (breaks: number[], from: number, limit: number): number => {
  let best = 0;
  for (const edge of breaks) {
    if (edge > limit) break;
    if (edge > from + 40) best = edge;
  }
  return best > 0 ? best : limit;
};

export const downloadDocx = (base64: string, fileName: string) =>
  triggerDownload(
    new Blob([base64ToBuffer(base64)], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
    `${fileName}.docx`,
  );

/**
 * Satu atau beberapa .docx (base64) dijadikan SATU file PDF; berkas disusun
 * berurutan (mis. daftar hadir lalu berita acara).
 */
export async function downloadPdfFromDocx(sources: string | string[], fileName: string) {
  const list = Array.isArray(sources) ? sources : [sources];
  const [{ renderAsync }, { default: html2canvas }, { jsPDF }] = await Promise.all([
    import("docx-preview"),
    import("html2canvas"),
    import("jspdf"),
  ]);

  const doc: { pdf: InstanceType<typeof jsPDF> | null } = { pdf: null };
  const addSlice = (
    canvas: HTMLCanvasElement,
    scale: number,
    fromY: number,
    toY: number,
    width: number,
    pageHeight: number,
  ) => {
    const slice = document.createElement("canvas");
    slice.width = canvas.width;
    slice.height = Math.round(pageHeight * scale);
    const ctx = slice.getContext("2d");
    if (!ctx) throw new Error("Kanvas tidak tersedia");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, slice.width, slice.height);
    const srcY = Math.round(fromY * scale);
    const srcH = Math.min(Math.round((toY - fromY) * scale), canvas.height - srcY);
    ctx.drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);

    if (!doc.pdf) {
      doc.pdf = new jsPDF({
        unit: "px",
        format: [width, pageHeight],
        orientation: width > pageHeight ? "landscape" : "portrait",
        hotfixes: ["px_scaling"],
        compress: true,
      });
    } else {
      doc.pdf.addPage([width, pageHeight], width > pageHeight ? "landscape" : "portrait");
    }
    doc.pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, width, pageHeight);
  };

  for (const base64 of list) {
    const host = document.createElement("div");
    host.setAttribute(HOST_ATTR, "");
    host.style.cssText = "position:fixed;left:-10000px;top:0;background:#fff;";
    document.body.appendChild(host);
    try {
      await renderAsync(base64ToBuffer(base64), host, undefined, {
        inWrapper: false,
        breakPages: true,
        ignoreLastRenderedPageBreak: false,
      });

      const pages = Array.from(host.querySelectorAll<HTMLElement>("section.docx"));
      if (pages.length === 0) throw new Error("Dokumen kosong");

      for (const page of pages) {
        const width = page.offsetWidth;
        const height = page.offsetHeight;
        const pageHeight = pageHeightOf(page, width);
        const canvas = await html2canvas(page, {
          scale: RENDER_SCALE,
          backgroundColor: "#ffffff",
          useCORS: true,
          logging: false,
          onclone: stripPageStyles,
        });
        const breaks = breakPoints(page);
        let from = 0;
        while (from < height - 1) {
          const limit = from + pageHeight;
          const to = limit >= height ? height : pickBreak(breaks, from, limit);
          addSlice(canvas, RENDER_SCALE, from, to, width, pageHeight);
          from = to;
        }
      }
    } finally {
      host.remove();
    }
  }
  if (!doc.pdf) throw new Error("Dokumen kosong");
  triggerDownload(doc.pdf.output("blob"), `${fileName}.pdf`);
}
