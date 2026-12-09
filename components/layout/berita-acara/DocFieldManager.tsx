"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Copy, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import {
  createDocField,
  deleteDocField,
  moveDocField,
  updateDocField,
} from "@/actions/doc-fields";
import {
  FIELD_KIND_LABELS,
  keyFromLabel,
  type DocFieldKind,
} from "@/lib/doc-field-defs";
import { useConfirm } from "@/hooks/useConfirm";

export type DocFieldRow = {
  id: string;
  key: string;
  label: string;
  kind: DocFieldKind;
  options: string[];
  required: boolean;
};

type Props = {
  fields: DocFieldRow[];
  /** Penanda yang terpakai di template aktif (untuk peringatan "belum dipakai"). */
  usedKeys: string[];
};

type Draft = { label: string; kind: DocFieldKind; optionsText: string; required: boolean };

const EMPTY_DRAFT: Draft = { label: "", kind: "TEXT", optionsText: "", required: false };
const INPUT = "w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600";

const toInput = (d: Draft) => ({
  label: d.label,
  kind: d.kind,
  options: d.optionsText.split("\n"),
  required: d.required,
});

export default function DocFieldManager({ fields, usedKeys }: Props) {
  const { confirm, dialog } = useConfirm();
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [busy, setBusy] = useState(false);
  const used = new Set(usedKeys);

  const startNew = () => {
    setDraft(EMPTY_DRAFT);
    setEditingId("new");
  };

  const startEdit = (f: DocFieldRow) => {
    setDraft({
      label: f.label,
      kind: f.kind,
      optionsText: f.options.join("\n"),
      required: f.required,
    });
    setEditingId(f.id);
  };

  const run = async (action: () => Promise<{ success: boolean; message?: string }>) => {
    setBusy(true);
    try {
      const res = await action();
      if (!res.success) return toast.error(res.message);
      if (res.message) toast.success(res.message);
      setEditingId(null);
    } finally {
      setBusy(false);
    }
  };

  const save = () =>
    run(() =>
      editingId === "new"
        ? createDocField(toInput(draft))
        : updateDocField(editingId as string, toInput(draft)),
    );

  const remove = async (f: DocFieldRow) => {
    const ok = await confirm({
      title: `Hapus kolom "${f.label}"?`,
      message: "Isian yang sudah tersimpan tidak ikut terhapus.",
      confirmLabel: "Ya, hapus",
      tone: "danger",
    });
    if (!ok) return;
    run(() => deleteDocField(f.id));
  };

  const copyKey = async (key: string) => {
    try {
      await navigator.clipboard.writeText(`{{${key}}}`);
      toast.success("Penanda disalin. Tempel di file Word.");
    } catch {
      toast.error("Gagal menyalin. Salin manual.");
    }
  };

  const keyPreview = keyFromLabel(draft.label);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {dialog}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Kolom isian pengawas</h2>
          <p className="mt-1 text-sm text-gray-500">
            Tambah kolom yang diisi pengawas untuk berita acara dan daftar hadir. Tempel
            penandanya di file Word, dan kolom langsung muncul di form pengawas.
          </p>
        </div>
        <button type="button" onClick={startNew} disabled={busy} className="btn btn-primary">
          <Plus size={16} /> Tambah kolom
        </button>
      </div>

      {editingId && (
        <div className="mt-4 space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4">
          <label className="block text-sm font-semibold text-gray-700">
            Nama kolom
            <input
              value={draft.label}
              maxLength={60}
              onChange={(e) => setDraft({ ...draft, label: e.target.value })}
              placeholder="mis. Kondisi ruang"
              className={`${INPUT} mt-1`}
            />
          </label>
          {editingId === "new" && keyPreview && (
            <p className="text-xs text-gray-500">
              Penanda di Word: <code className="font-mono text-teal-700">{`{{${keyPreview}}}`}</code>
            </p>
          )}
          <label className="block text-sm font-semibold text-gray-700">
            Jenis isian
            <select
              value={draft.kind}
              onChange={(e) => setDraft({ ...draft, kind: e.target.value as DocFieldKind })}
              className={`${INPUT} mt-1`}
            >
              {Object.entries(FIELD_KIND_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {draft.kind === "CHOICE" && (
            <label className="block text-sm font-semibold text-gray-700">
              Pilihan (satu per baris)
              <textarea
                rows={4}
                value={draft.optionsText}
                onChange={(e) => setDraft({ ...draft, optionsText: e.target.value })}
                placeholder={"Kondusif\nCukup\nGaduh"}
                className={`${INPUT} mt-1`}
              />
            </label>
          )}
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={draft.required}
              onChange={(e) => setDraft({ ...draft, required: e.target.checked })}
            />
            Wajib diisi sebelum dokumen diunduh
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setEditingId(null)} className="btn btn-secondary">
              Batal
            </button>
            <button type="button" onClick={save} disabled={busy} className="btn btn-primary">
              {busy && <Loader2 size={16} className="animate-spin" />} Simpan kolom
            </button>
          </div>
        </div>
      )}

      {fields.length === 0 ? (
        <p className="mt-4 text-sm text-gray-500">
          Belum ada kolom buatan admin. Penanda kustom yang ditulis langsung di template tetap
          muncul di form pengawas.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
          {fields.map((f, i) => (
            <li key={f.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-gray-900">
                  {f.label}
                  {f.required && <span className="text-red-500"> *</span>}
                  <span className="ml-2 text-xs font-medium text-gray-400">
                    {FIELD_KIND_LABELS[f.kind]}
                  </span>
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                  <code className="font-mono text-teal-700">{`{{${f.key}}}`}</code>
                  <button
                    type="button"
                    onClick={() => copyKey(f.key)}
                    aria-label="Salin penanda"
                    className="text-gray-400 hover:text-teal-600"
                  >
                    <Copy size={13} />
                  </button>
                  {!used.has(f.key) && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-700">
                      belum dipakai di template
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label="Naikkan"
                  disabled={busy || i === 0}
                  onClick={() => run(() => moveDocField(f.id, "up"))}
                  className="rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                >
                  <ArrowUp size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Turunkan"
                  disabled={busy || i === fields.length - 1}
                  onClick={() => run(() => moveDocField(f.id, "down"))}
                  className="rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:bg-gray-50 disabled:opacity-40"
                >
                  <ArrowDown size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Ubah"
                  onClick={() => startEdit(f)}
                  className="rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:text-blue-600"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  aria-label="Hapus"
                  onClick={() => remove(f)}
                  className="rounded-lg border border-gray-200 p-1.5 text-gray-500 hover:text-red-600"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
