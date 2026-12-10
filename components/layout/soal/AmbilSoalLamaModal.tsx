"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Copy, Loader2, X } from "lucide-react";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import {
  ambilDariJenisLain,
  getSoalSumber,
  type SourceQuestion,
} from "@/actions/question-reuse";
import "katex/dist/katex.min.css";

type Source = { id: string; name: string; count: number };

type Props = {
  subjectId: string;
  typeId: string;
  classId: string;
  sources: Source[];
};

const TYPE_LABEL: Record<string, string> = {
  MULTIPLE_CHOICE: "Pilihan Ganda",
  MULTIPLE_CHOICE_COMPLEX: "PG Kompleks",
  MATCHING: "Menjodohkan",
  ESSAY: "Esai",
  TRUE_FALSE: "Benar / Salah",
};

/** Pilih jenis ujian lama (mis. ASAS 2025), centang soalnya, salin ke paket yang sedang dibuka. */
export default function AmbilSoalLamaModal({
  subjectId,
  typeId,
  classId,
  sources,
}: Props) {
  const [open, setOpen] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const [questions, setQuestions] = useState<SourceQuestion[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, startLoad] = useTransition();
  const [copying, startCopy] = useTransition();

  const close = () => {
    setOpen(false);
    setSourceId("");
    setQuestions([]);
    setSelected([]);
  };

  const pickSource = (id: string) => {
    setSourceId(id);
    setQuestions([]);
    setSelected([]);
    if (!id) return;
    startLoad(async () => {
      const res = await getSoalSumber(subjectId, id);
      if (res.success) setQuestions(res.data);
      else toast.error(res.message ?? "Gagal memuat soal.");
    });
  };

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const allChecked =
    questions.length > 0 && selected.length === questions.length;

  const copy = () =>
    startCopy(async () => {
      const res = await ambilDariJenisLain(
        selected,
        subjectId,
        typeId,
        classId,
      );
      if (res.success) {
        toast.success(res.message);
        close();
      } else {
        toast.error(res.message);
      }
    });

  if (sources.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl"
      >
        <Copy size={16} /> Ambil dari ujian lain
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl ring-1 ring-gray-200">
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Ambil soal dari ujian lain
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Soal disalin ke paket ini. Soal asli dan ujian lama tidak
                  berubah, salinannya bebas diedit atau dihapus.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="border-b border-gray-100 p-5">
              <label className="mb-1 block text-xs font-bold text-gray-600">
                Jenis ujian sumber
              </label>
              <select
                value={sourceId}
                onChange={(e) => pickSource(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">Pilih jenis ujian...</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.count} soal)
                  </option>
                ))}
              </select>
            </div>

            <div className="min-h-[120px] flex-1 overflow-y-auto">
              {loading && (
                <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500">
                  <Loader2 size={16} className="animate-spin" /> Memuat soal...
                </div>
              )}
              {!loading && sourceId && questions.length === 0 && (
                <p className="p-10 text-center text-sm text-gray-500">
                  Tidak ada soal milik Anda di jenis ujian ini.
                </p>
              )}
              {!loading && questions.length > 0 && (
                <div className="divide-y divide-gray-100">
                  <label className="flex cursor-pointer items-center gap-3 bg-gray-50 px-5 py-3 text-sm font-bold text-gray-700">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300"
                      checked={allChecked}
                      onChange={() =>
                        setSelected(
                          allChecked ? [] : questions.map((q) => q.id),
                        )
                      }
                    />
                    Pilih semua ({questions.length})
                  </label>
                  {questions.map((q) => (
                    <label
                      key={q.id}
                      className={`flex cursor-pointer items-start gap-3 px-5 py-4 hover:bg-gray-50 ${
                        selected.includes(q.id) ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="mt-1.5 h-4 w-4 rounded border-gray-300"
                        checked={selected.includes(q.id)}
                        onChange={() => toggle(q.id)}
                      />
                      <div className="min-w-0 flex-1">
                        <RichTextReadOnly content={q.text} />
                        <div className="mt-2 flex flex-wrap gap-2 text-xs">
                          <span className="rounded-md border border-blue-100 bg-blue-50 px-2 py-1 font-bold text-blue-600">
                            {TYPE_LABEL[q.type] ?? q.type}
                          </span>
                          <span className="rounded-md bg-gray-100 px-2 py-1 text-gray-500">
                            Bobot {q.score}
                          </span>
                          {q.classNames.length > 0 && (
                            <span className="rounded-md bg-gray-100 px-2 py-1 text-gray-500">
                              Kelas {q.classNames.join(", ")}
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-gray-100 p-4">
              <span className="text-sm text-gray-500">
                {selected.length} soal dipilih
              </span>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={close}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={copy}
                  disabled={copying || selected.length === 0}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {copying && <Loader2 size={14} className="animate-spin" />}
                  Salin ke paket ini
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
