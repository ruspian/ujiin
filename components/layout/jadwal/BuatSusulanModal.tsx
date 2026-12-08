"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  createMakeupExam,
  getMakeupCandidates,
  type MakeupCandidate,
} from "@/actions/exam-susulan";
import { formatTimeToInput } from "@/lib/formatDateTime";

type Props = {
  exam: { id: string; title: string; startTime: Date; endTime: Date };
  onClose: () => void;
};

const WITA_OFFSET = "+08:00";

export default function BuatSusulanModal({ exam, onClose }: Props) {
  const [candidates, setCandidates] = useState<MakeupCandidate[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [date, setDate] = useState("");
  const [start, setStart] = useState(formatTimeToInput(exam.startTime));
  const [end, setEnd] = useState(formatTimeToInput(exam.endTime));
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getMakeupCandidates(exam.id).then((res) => {
      if (!res.success) {
        toast.error(res.message);
        setCandidates([]);
        return;
      }
      setCandidates(res.data);
      setSelected(new Set(res.data.map((s) => s.id)));
    });
  }, [exam.id]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const canSubmit = Boolean(date && start && end && selected.size > 0) && !isSubmitting;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const result = await createMakeupExam({
        parentExamId: exam.id,
        studentIds: [...selected],
        startTime: `${date}T${start}:00${WITA_OFFSET}`,
        endTime: `${date}T${end}:00${WITA_OFFSET}`,
      });
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-gray-200">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Buat Susulan</h2>
            <p className="text-xs text-gray-500">{exam.title}</p>
          </div>
          <button
            type="button"
            aria-label="Tutup"
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">
          <label className="col-span-3 text-xs font-semibold text-gray-600 sm:col-span-1">
            Tanggal
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-semibold text-gray-600">
            Mulai
            <input
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs font-semibold text-gray-600">
            Selesai
            <input
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            />
          </label>
        </div>

        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-600">
          <span>Siswa belum ikut ({selected.size}/{candidates?.length ?? 0})</span>
          {candidates && candidates.length > 0 && (
            <button
              type="button"
              className="text-teal-600 hover:underline"
              onClick={() =>
                setSelected(
                  selected.size === candidates.length
                    ? new Set()
                    : new Set(candidates.map((s) => s.id)),
                )
              }
            >
              {selected.size === candidates.length ? "Kosongkan" : "Pilih semua"}
            </button>
          )}
        </div>

        <div className="mb-4 min-h-24 flex-1 overflow-y-auto rounded-xl border border-gray-200">
          {candidates === null ? (
            <div className="flex justify-center p-6 text-gray-400">
              <Loader2 className="animate-spin" size={20} />
            </div>
          ) : candidates.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">
              Semua siswa sudah mengerjakan jadwal ini.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {candidates.map((s) => (
                <li key={s.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={selected.has(s.id)}
                      onChange={() => toggle(s.id)}
                    />
                    <span className="flex-1 font-medium text-gray-800">{s.name}</span>
                    <span className="text-xs text-gray-400">{s.className}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {isSubmitting ? "Membuat..." : "Buat Susulan"}
          </button>
        </div>
      </div>
    </div>
  );
}
