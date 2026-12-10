"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles, X, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { generateAiQuestions } from "@/actions/ai-questions";
import { importQuestions } from "@/actions/question";
import {
  AI_LEVELS,
  AI_MAX_MATERIAL_CHARS,
  AI_MAX_QUESTIONS,
  type AiLevel,
  type AiQuestionType,
} from "@/lib/ai-questions";
import type { ExcelRow, Props } from "@/types/question";

const TYPE_LABEL: Record<AiQuestionType, string> = {
  MULTIPLE_CHOICE: "Pilihan Ganda",
  MULTIPLE_CHOICE_COMPLEX: "PG Kompleks",
  TRUE_FALSE: "Benar/Salah",
  ESSAY: "Esai",
};

const OPTION_KEYS = ["Opsi_A", "Opsi_B", "Opsi_C", "Opsi_D", "Opsi_E"] as const;

const plain = (value: unknown) =>
  String(value ?? "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

export default function AiGeneratorModal({
  subjectId,
  classId,
  typeId,
  onClose,
}: Props & { onClose: () => void }) {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [material, setMaterial] = useState("");
  const [count, setCount] = useState(5);
  const [type, setType] = useState<AiQuestionType>("MULTIPLE_CHOICE");
  const [level, setLevel] = useState<AiLevel>("sedang");
  const [score, setScore] = useState(10);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<ExcelRow[]>([]);
  const [checked, setChecked] = useState<boolean[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);

  const generate = async () => {
    setBusy(true);
    setRows([]);
    setSkipped([]);
    try {
      const res = await generateAiQuestions({ subjectId, topic, material, count, type, level });
      if (!res.success) {
        toast.error(res.message);
        return;
      }
      setRows(res.rows);
      setChecked(res.rows.map(() => true));
      setSkipped(res.skipped);
    } catch {
      toast.error("Gagal menghubungi server. Coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  const selected = rows.filter((_, i) => checked[i]);

  const save = async () => {
    if (selected.length === 0) return;
    setSaving(true);
    try {
      const res = await importQuestions({
        subjectId,
        classIds: classId ? classId.split(",") : [],
        typeId,
        questions: selected.map((row) => ({ ...row, Skor: score })),
      });
      if (res.success) {
        toast.success(res.message);
        router.refresh();
        onClose();
      } else {
        toast.error(res.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const field =
    "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-6 shadow-xl">
        <button
          onClick={onClose}
          disabled={busy || saving}
          aria-label="Tutup"
          className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 disabled:opacity-50"
        >
          <X size={20} />
        </button>

        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-violet-600">
            <Sparkles size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Buat Soal dengan AI</h2>
            <p className="text-xs text-gray-500">
              Hasilnya berupa draf. Periksa kunci jawaban sebelum disimpan.
            </p>
          </div>
        </div>

        <div className="space-y-3 overflow-y-auto pr-1">
          {rows.length === 0 ? (
            <>
              <label className="block text-sm font-semibold text-gray-700">
                Topik
                <input
                  className={`${field} mt-1 font-normal`}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="mis. Sistem pencernaan manusia"
                  maxLength={200}
                />
              </label>
              <label className="block text-sm font-semibold text-gray-700">
                Materi (opsional, supaya soal sesuai bahan ajar Anda)
                <textarea
                  className={`${field} mt-1 min-h-28 font-normal`}
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  maxLength={AI_MAX_MATERIAL_CHARS}
                  placeholder="Tempel ringkasan materi di sini"
                />
                <span className="text-xs font-normal text-gray-400">
                  {material.length}/{AI_MAX_MATERIAL_CHARS} karakter
                </span>
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <label className="text-sm font-semibold text-gray-700">
                  Jenis
                  <select className={`${field} mt-1 font-normal`} value={type} onChange={(e) => setType(e.target.value as AiQuestionType)}>
                    {Object.entries(TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold text-gray-700">
                  Jumlah
                  <input type="number" min={1} max={AI_MAX_QUESTIONS} className={`${field} mt-1 font-normal`} value={count} onChange={(e) => setCount(Math.min(AI_MAX_QUESTIONS, Math.max(1, Number(e.target.value) || 1)))} />
                </label>
                <label className="text-sm font-semibold text-gray-700">
                  Tingkat
                  <select className={`${field} mt-1 font-normal`} value={level} onChange={(e) => setLevel(e.target.value as AiLevel)}>
                    {AI_LEVELS.map((l) => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold text-gray-700">
                  Bobot/soal
                  <input type="number" min={1} className={`${field} mt-1 font-normal`} value={score} onChange={(e) => setScore(Math.max(1, Number(e.target.value) || 1))} />
                </label>
              </div>
              <button
                onClick={generate}
                disabled={busy || topic.trim().length < 3}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 py-2.5 text-sm font-bold text-white transition-colors hover:bg-violet-700 disabled:bg-violet-300"
              >
                {busy ? (<><Loader2 size={18} className="animate-spin" /> AI sedang membuat soal...</>) : (<><Sparkles size={18} /> Buat Draf Soal</>)}
              </button>
              <p className="text-center text-xs text-gray-400">
                Maksimal {AI_MAX_QUESTIONS} soal per permintaan. Jangan menempelkan data pribadi siswa.
              </p>
            </>
          ) : (
            <>
              {skipped.length > 0 && (
                <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{skipped.length} soal dibuang karena tidak valid: {skipped.join("; ")}</span>
                </div>
              )}
              <ol className="space-y-3">
                {rows.map((row, i) => {
                  const options = OPTION_KEYS.flatMap((k, idx) => (row[k] ? [{ id: "ABCDE"[idx], text: plain(row[k]) }] : []));
                  const keys = String(row.Kunci_Jawaban ?? "").split(",");
                  return (
                    <li key={i} className={`rounded-xl border p-3 text-sm ${checked[i] ? "border-violet-200 bg-violet-50/40" : "border-gray-200 opacity-50"}`}>
                      <label className="flex cursor-pointer gap-3">
                        <input type="checkbox" className="mt-1" checked={checked[i] ?? false} onChange={(e) => setChecked((c) => c.map((v, idx) => (idx === i ? e.target.checked : v)))} />
                        <span className="flex-1">
                          <span className="font-semibold text-gray-900">{i + 1}. {plain(row.Teks_Soal)}</span>
                          {options.map((o) => (
                            <span key={o.id} className={`mt-1 flex gap-2 ${keys.includes(o.id) ? "font-bold text-emerald-700" : "text-gray-600"}`}>
                              <span>{o.id}.</span>
                              <span>{o.text}</span>
                              {keys.includes(o.id) && <CheckCircle2 size={14} className="mt-0.5" />}
                            </span>
                          ))}
                          {row.Tipe_Soal === "TRUE_FALSE" && (
                            <span className="mt-1 block font-bold text-emerald-700">Kunci: {String(row.Kunci_Jawaban)}</span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ol>
              <div className="flex gap-3 pt-2">
                <button onClick={() => { setRows([]); setSkipped([]); }} disabled={saving} className="w-full rounded-xl border border-gray-300 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                  Buat Ulang
                </button>
                <button onClick={save} disabled={saving || selected.length === 0} className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:bg-teal-300">
                  {saving ? <Loader2 size={18} className="animate-spin" /> : null}
                  Simpan {selected.length} Soal
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
