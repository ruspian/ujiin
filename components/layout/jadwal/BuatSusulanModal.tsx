"use client";

import { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  createMakeupExam,
  getMakeupCandidates,
  getMakeupConflicts,
  type MakeupCandidate,
} from "@/actions/exam-susulan";
import { formatTimeToInput } from "@/lib/formatDateTime";
import { useConfirm } from "@/hooks/useConfirm";

type Props = {
  exam: { id: string; title: string; startTime: Date; endTime: Date };
  onClose: () => void;
};

const WITA_OFFSET = "+08:00";

/** Tanggal & jam sekarang di WITA (format input date/time). */
const nowInWita = (plusMinutes = 0) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(Date.now() + plusMinutes * 60_000));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
};

export default function BuatSusulanModal({ exam, onClose }: Props) {
  const { confirm, dialog } = useConfirm();
  const [candidates, setCandidates] = useState<MakeupCandidate[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [conflicts, setConflicts] = useState<Map<string, string>>(new Map());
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
      // yang belum mengerjakan tercentang; yang sudah (terputus) harus dicentang sendiri
      setSelected(
        new Set(res.data.filter((s) => !s.hasAttempt).map((s) => s.id)),
      );
    });
  }, [exam.id]);

  const selectedKey = [...selected].sort().join(",");
  useEffect(() => {
    if (!date || !start || !end || selected.size === 0) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      getMakeupConflicts({
        studentIds: [...selected],
        startTime: `${date}T${start}:00${WITA_OFFSET}`,
        endTime: `${date}T${end}:00${WITA_OFFSET}`,
      }).then((res) => {
        if (!cancelled)
          setConflicts(
            new Map(res.data.map((c) => [c.studentId, c.examTitle])),
          );
      });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // selectedKey mewakili isi `selected`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, start, end, selectedKey]);

  const canCheckConflict = Boolean(date && start && end);

  const startNow = () => {
    const from = nowInWita();
    const until = nowInWita(180);
    setDate(from.date);
    setStart(from.time);
    // batas akhir tidak melewati tengah malam
    setEnd(until.date === from.date ? until.time : "23:59");
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const canSubmit =
    Boolean(date && start && end && selected.size > 0) && !isSubmitting;

  const resetIds = (candidates ?? [])
    .filter((s) => s.hasAttempt && selected.has(s.id))
    .map((s) => s.id);

  const handleSubmit = async () => {
    if (
      resetIds.length > 0 &&
      !(await confirm({
        title: "Hapus jawaban lama?",
        message: `Jawaban dan nilai lama ${resetIds.length} siswa akan DIHAPUS dan diganti hasil susulan. Tindakan ini tidak bisa dibatalkan.`,
        confirmLabel: "Ya, hapus & buat susulan",
        tone: "danger",
      }))
    ) {
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await createMakeupExam({
        parentExamId: exam.id,
        studentIds: [...selected],
        resetStudentIds: resetIds,
        startTime: `${date}T${start}:00${WITA_OFFSET}`,
        endTime: `${date}T${end}:00${WITA_OFFSET}`,
      });
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan!",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
      {dialog}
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

        <div className="mb-4 flex items-start justify-between gap-3 text-xs text-gray-500">
          <p>
            Jendela lebar = siswa bisa mulai kapan saja di rentang itu, asal
            pengawas memberi token. Jadwal utama selalu tampil lebih dulu.
          </p>
          <button
            type="button"
            onClick={startNow}
            className="shrink-0 rounded-lg border border-teal-200 px-2.5 py-1.5 font-semibold text-teal-700 hover:bg-teal-50"
          >
            Mulai sekarang
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-600">
          <span>
            Siswa ({selected.size}/{candidates?.length ?? 0})
          </span>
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
              {selected.size === candidates.length
                ? "Kosongkan"
                : "Pilih semua"}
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
              Tidak ada siswa di jadwal ini.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {candidates.map((s) => (
                <li key={s.id}>
                  <label
                    className={`flex items-center gap-3 px-3 py-2 text-sm ${
                      s.ongoing
                        ? "opacity-50"
                        : "cursor-pointer hover:bg-gray-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(s.id)}
                      disabled={s.ongoing}
                      onChange={() => toggle(s.id)}
                    />
                    <span className="flex-1">
                      <span className="font-medium text-gray-800">
                        {s.name}
                      </span>
                      {s.hasAttempt && (
                        <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-600">
                          {s.ongoing
                            ? "masih mengerjakan"
                            : `sudah mengerjakan${s.score !== null ? ` (nilai ${Math.round(s.score)})` : ""}: dicentang = jawaban lama dihapus`}
                        </span>
                      )}
                      {canCheckConflict &&
                        conflicts.has(s.id) &&
                        selected.has(s.id) && (
                          <span className="mt-0.5 block text-xs text-amber-600">
                            Bentrok dengan {conflicts.get(s.id)}: jadwal utama
                            tampil dulu, susulan muncul setelah selesai.
                          </span>
                        )}
                    </span>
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
