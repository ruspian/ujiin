import DocxMerger from "docx-merger";

/** Gabungkan beberapa .docx menjadi satu berkas (tiap dokumen mulai di halaman baru). */
export const mergeDocx = (files: Buffer[]): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    try {
      if (files.length === 1) return resolve(files[0]);
      new DocxMerger({ pageBreak: true }, files).save("nodebuffer", resolve);
    } catch (error) {
      reject(error);
    }
  });
