"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArchiveRestore, Loader2 } from "lucide-react";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import { ambilDariArsip } from "@/actions/question-archive";
import "katex/dist/katex.min.css";

type ArchivedQuestion = {
  id: string;
  text: string;
  type: string;
  score: number;
  createdAt: Date;
};

type Props = {
  questions: ArchivedQuestion[];
  subjectId: string;
  typeId: string;
  classId: string;
};

const TYPE_LABEL: Record<string, string> = {
  MULTIPLE_CHOICE: "Pilihan Ganda",
  MULTIPLE_CHOICE_COMPLEX: "Pilihan Ganda Kompleks",
  MATCHING: "Menjodohkan",
  ESSAY: "Uraian / Esai",
  TRUE_FALSE: "Benar / Salah",
};

const formatDate = (d: Date) =>
  new Date(d).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** Daftar soal arsip: guru mencentang soal lalu mengambilnya (disalin) ke paket aktif. */
export default function ArchivedQuestionList({
  questions,
  subjectId,
  typeId,
  classId,
}: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const allChecked =
    questions.length > 0 && selected.length === questions.length;

  const take = () =>
    startTransition(async () => {
      const res = await ambilDariArsip(selected, subjectId, typeId, classId);
      if (res.success) {
        toast.success(res.message);
        setSelected([]);
      } else {
        toast.error(res.message);
      }
    });

  if (questions.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
        Belum ada soal di arsip untuk paket ini.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-3 text-sm font-bold text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            className="w-4 h-4 rounded border-gray-300 text-blue-600"
            checked={allChecked}
            onChange={() =>
              setSelected(allChecked ? [] : questions.map((q) => q.id))
            }
          />
          {selected.length > 0
            ? `${selected.length} soal dipilih`
            : "Pilih semua di halaman ini"}
        </label>
        <button
          type="button"
          onClick={take}
          disabled={pending || selected.length === 0}
          className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-50"
        >
          {pending ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <ArchiveRestore size={14} />
          )}
          Ambil ke paket aktif
        </button>
      </div>

      <div className="divide-y divide-gray-100">
        {questions.map((q) => (
          <label
            key={q.id}
            className={`p-5 flex gap-4 items-start cursor-pointer hover:bg-gray-50 ${
              selected.includes(q.id) ? "bg-blue-50/30" : ""
            }`}
          >
            <input
              type="checkbox"
              className="mt-1.5 w-4 h-4 rounded border-gray-300 text-blue-600"
              checked={selected.includes(q.id)}
              onChange={() => toggle(q.id)}
            />
            <div className="flex-1 min-w-0">
              <RichTextReadOnly content={q.text} />
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded-md border border-blue-100">
                  {TYPE_LABEL[q.type] ?? q.type}
                </span>
                <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                  Bobot {q.score}
                </span>
                <span className="text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                  Dibuat {formatDate(q.createdAt)}
                </span>
              </div>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
