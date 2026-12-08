import { Download, FileText, Loader2 } from "lucide-react";
import type { BeritaAcaraFormState, DocumentFormat } from "@/types/berita-acara";

type DownloadSectionProps = {
  form: BeritaAcaraFormState | null;
  busy: string | null;
  onDownload: (format: DocumentFormat) => void;
};

/** Unduh berita acara + daftar hadir dalam satu file (PDF atau Word). */
export default function DownloadSection({ form, busy, onDownload }: DownloadSectionProps) {
  const disabled =
    busy !== null || !form || (!form.hasBeritaAcaraTemplate && !form.hasAbsensiTemplate);

  return (
    <section className="rounded-xl border border-teal-100 bg-teal-50 p-5">
      <h2 className="text-lg font-bold text-gray-900">Unduh Dokumen</h2>
      <p className="mt-1 text-sm text-gray-600">
        Berita acara dan daftar hadir digabung dalam satu file, siap dicetak.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onDownload("pdf")}
          className="btn btn-primary"
        >
          {busy === "doc-pdf" ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
          Unduh PDF
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onDownload("docx")}
          className="btn btn-secondary"
        >
          {busy === "doc-docx" ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
          Unduh Word
        </button>
      </div>
    </section>
  );
}
