"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Download, FileText, Loader2, Trash2, Upload } from "lucide-react";
import {
  deleteDocTemplate,
  setActiveDocTemplate,
  uploadDocTemplate,
} from "@/actions/berita-acara";
import type { TemplateTag } from "@/lib/doc-template";
import BeritaAcaraGuide from "@/components/layout/berita-acara/BeritaAcaraGuide";
import {
  SERVER_FIELDS,
  STUDENT_FIELDS,
  customFieldsOf,
  humanizeField,
} from "@/lib/doc-fields";
import { useConfirm } from "@/hooks/useConfirm";

export type TemplateRow = {
  id: string;
  type: "ABSENSI" | "BERITA_ACARA";
  name: string;
  fileName: string;
  tags: TemplateTag[];
  active: boolean;
  createdAt: string;
};

const SECTIONS: {
  type: TemplateRow["type"];
  title: string;
  sampleHref: string;
}[] = [
  {
    type: "ABSENSI",
    title: "Template Daftar Hadir",
    sampleHref: "/templates/contoh-daftar-hadir.docx",
  },
  {
    type: "BERITA_ACARA",
    title: "Template Berita Acara",
    sampleHref: "/templates/contoh-berita-acara.docx",
  },
];

function TemplateSection({
  type,
  title,
  sampleHref,
  items,
}: {
  type: TemplateRow["type"];
  title: string;
  sampleHref: string;
  items: TemplateRow[];
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { confirm, dialog } = useConfirm();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const upload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return toast.error("Pilih file .docx dulu.");
    const form = new FormData();
    form.set("type", type);
    form.set("name", name || file.name.replace(/\.docx$/i, ""));
    form.set("file", file);
    setBusy("upload");
    try {
      const res = await uploadDocTemplate(form);
      if (!res.success) return toast.error(res.message);
      toast.success(res.message);
      setName("");
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setBusy(null);
    }
  };

  const run = async (id: string, action: "use" | "delete") => {
    if (
      action === "delete" &&
      !(await confirm({
        title: "Hapus template ini?",
        message: items.find((t) => t.id === id)?.active
          ? "Template ini sedang AKTIF. Jika dihapus, pengawas tidak bisa membuat dokumen sampai ada template aktif lain."
          : "File template akan dihapus permanen dan tidak bisa dikembalikan.",
        confirmLabel: "Ya, hapus",
        tone: "danger",
      }))
    ) {
      return;
    }
    setBusy(id);
    try {
      const res =
        action === "use" ? await setActiveDocTemplate(id) : await deleteDocTemplate(id);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {dialog}
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      <a
        href={sampleHref}
        download
        className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:underline"
      >
        <Download size={14} /> Unduh contoh template (Word)
      </a>

      <form onSubmit={upload} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama template (opsional)"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600 sm:w-64"
        />
        <input
          ref={fileRef}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="flex-1 rounded-xl border border-gray-300 px-3 py-1.5 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-teal-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-teal-700"
        />
        <button
          type="submit"
          disabled={busy === "upload"}
          className="btn btn-primary"
        >
          {busy === "upload" ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
          Unggah
        </button>
      </form>

      <ul className="mt-4 space-y-3">
        {items.length === 0 && (
          <li className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
            Belum ada template.
          </li>
        )}
        {items.map((t) => {
          const custom = customFieldsOf(t.tags);
          return (
            <li key={t.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText size={18} className="text-gray-400" />
                  <div>
                    <p className="text-sm font-bold text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.fileName}</p>
                  </div>
                  {t.active && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 size={12} /> Dipakai
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  {!t.active && (
                    <button
                      type="button"
                      disabled={busy === t.id}
                      onClick={() => run(t.id, "use")}
                      className="btn btn-secondary text-xs"
                    >
                      Pakai template ini
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Hapus template"
                    disabled={busy === t.id}
                    onClick={() => run(t.id, "delete")}
                    className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-xs text-gray-500">
                Penanda terdeteksi:{" "}
                <span className="font-mono">{t.tags.map((x) => x.name).join(", ")}</span>
              </p>
              {type === "BERITA_ACARA" && (
                <p className="mt-1 text-xs text-gray-500">
                  Kolom isian pengawas:{" "}
                  {custom.length
                    ? custom.map((c) => humanizeField(c.name)).join(", ")
                    : "tidak ada"}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FieldReference() {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">Daftar penanda yang tersedia</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-bold text-gray-700">Umum</h3>
          <ul className="space-y-1 text-sm">
            {SERVER_FIELDS.map((f) => (
              <li key={f.name} className="flex justify-between gap-3">
                <span className="font-mono text-teal-700">{`{{${f.name}}}`}</span>
                <span className="text-right text-gray-500">{f.label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold text-gray-700">
            Per siswa (di dalam {"{{#SISWA}} ... {{/SISWA}}"})
          </h3>
          <ul className="space-y-1 text-sm">
            {STUDENT_FIELDS.map((f) => (
              <li key={f.name} className="flex justify-between gap-3">
                <span className="font-mono text-teal-700">
                  {f.name.startsWith("TTD") ? `{{%${f.name}}}` : `{{${f.name}}}`}
                </span>
                <span className="text-right text-gray-500">{f.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default function TemplateManager({ templates }: { templates: TemplateRow[] }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <BeritaAcaraGuide />
      </div>
      {SECTIONS.map((s) => (
        <TemplateSection
          key={s.type}
          type={s.type}
          title={s.title}
          sampleHref={s.sampleHref}
          items={templates.filter((t) => t.type === s.type)}
        />
      ))}
      <FieldReference />
    </div>
  );
}
