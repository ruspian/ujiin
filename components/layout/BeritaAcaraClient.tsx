"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Save,
} from "lucide-react";
import {
  buildExamDocument,
  getAttendanceState,
  getBeritaAcaraForm,
  rotateAttendanceCode,
  saveBeritaAcaraData,
} from "@/actions/berita-acara";
import { downloadDocx, downloadPdfFromDocx } from "@/lib/docx-pdf-client";
import { REPLACEMENT_KEY, SIGNATURE_KEY, humanizeField, isLongField } from "@/lib/doc-fields";
import QrImage from "./QrImage";
import SignaturePad from "./SignaturePad";

type AttendanceState = Extract<Awaited<ReturnType<typeof getAttendanceState>>, { success: true }>;
type FormState = Extract<Awaited<ReturnType<typeof getBeritaAcaraForm>>, { success: true }>;

const POLL_MS = 8000;
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Makassar" });

type DocKind = "ABSENSI" | "BERITA_ACARA";

function DocButtons({
  kind,
  enabled,
  busy,
  onMake,
}: {
  kind: DocKind;
  enabled: boolean;
  busy: string | null;
  onMake: (kind: DocKind, format: "pdf" | "docx") => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={!enabled || busy !== null}
        onClick={() => onMake(kind, "pdf")}
        className="btn btn-primary"
      >
        {busy === `${kind}-pdf` ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
        Simpan PDF
      </button>
      <button
        type="button"
        disabled={!enabled || busy !== null}
        onClick={() => onMake(kind, "docx")}
        className="btn btn-secondary"
      >
        {busy === `${kind}-docx` ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
        Unduh Word
      </button>
    </div>
  );
}

export default function BeritaAcaraClient({ examId }: { examId: string }) {
  const [attendance, setAttendance] = useState<AttendanceState | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [replaced, setReplaced] = useState(false);

  const refreshAttendance = useCallback(async () => {
    const res = await getAttendanceState(examId);
    if (res.success) setAttendance(res);
  }, [examId]);

  useEffect(() => {
    // pemuatan awal + penyegaran berkala (siswa yang baru absen langsung tampil)
    const first = setTimeout(refreshAttendance, 0);
    const timer = setInterval(refreshAttendance, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refreshAttendance]);

  useEffect(() => {
    getBeritaAcaraForm(examId).then((res) => {
      if (!res.success) return;
      setForm(res);
      setValues(res.values);
      setReplaced(!!res.values[REPLACEMENT_KEY]);
    });
  }, [examId]);

  const rotate = async () => {
    if (!window.confirm("Ganti kode absen? Kode/QR yang lama tidak berlaku lagi.")) return;
    const res = await rotateAttendanceCode(examId);
    if (res.success) {
      toast.success(res.message);
      refreshAttendance();
    } else toast.error(res.message);
  };

  const makeDocument = async (kind: DocKind, format: "pdf" | "docx") => {
    const key = `${kind}-${format}`;
    setBusy(key);
    try {
      // simpan isian terbaru dulu supaya PDF memuat yang sedang diketik
      const saved = await saveBeritaAcaraData(examId, values);
      if (!saved.success) return toast.error(saved.message);
      const doc = await buildExamDocument(examId, kind);
      if (!doc.success) return toast.error(doc.message);
      if (format === "pdf") await downloadPdfFromDocx(doc.base64, doc.fileName);
      else downloadDocx(doc.base64, doc.fileName);
      toast.success(format === "pdf" ? "PDF tersimpan." : "File Word tersimpan.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal membuat dokumen. Coba lagi.");
    } finally {
      setBusy(null);
    }
  };

  const saveForm = async () => {
    setBusy("save");
    try {
      const res = await saveBeritaAcaraData(examId, values);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
    } finally {
      setBusy(null);
    }
  };

  /** Berita acara + daftar hadir dijadikan satu file PDF (berita acara dulu, daftar hadir sebagai lampiran). */
  const makeCombined = async () => {
    setBusy("GABUNGAN-pdf");
    try {
      const saved = await saveBeritaAcaraData(examId, values);
      if (!saved.success) return toast.error(saved.message);
      const [report, roster] = await Promise.all([
        buildExamDocument(examId, "BERITA_ACARA"),
        buildExamDocument(examId, "ABSENSI"),
      ]);
      if (!report.success) return toast.error(report.message);
      if (!roster.success) return toast.error(roster.message);
      await downloadPdfFromDocx([report.base64, roster.base64], `${report.fileName}-lengkap`);
      toast.success("PDF gabungan tersimpan.");
    } catch (error) {
      console.error(error);
      toast.error("Gagal membuat dokumen. Coba lagi.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* PENGAWAS */}
      {form && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">Pengawas</h2>
          <p className="mt-2 text-sm text-gray-600">
            Pengawas utama:{" "}
            <span className="font-bold text-gray-900">{form.supervisorName || "-"}</span>
          </p>
          <label className="mt-3 flex items-center gap-2 text-sm font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={replaced}
              onChange={(e) => {
                setReplaced(e.target.checked);
                if (!e.target.checked) setValues({ ...values, [REPLACEMENT_KEY]: "" });
              }}
              className="h-4 w-4 accent-teal-600"
            />
            Pengawas utama berhalangan, digantikan pengawas pengganti
          </label>
          {replaced && (
            <label className="mt-3 block">
              <span className="mb-1 block text-sm font-semibold text-gray-700">
                Nama pengawas pengganti
              </span>
              <input
                value={values[REPLACEMENT_KEY] ?? ""}
                onChange={(e) => setValues({ ...values, [REPLACEMENT_KEY]: e.target.value })}
                maxLength={100}
                placeholder="Nama lengkap beserta gelar"
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600 md:max-w-md"
              />
              <span className="mt-1 block text-xs text-gray-400">
                Nama ini dipakai di berita acara dan daftar hadir. Jangan lupa isi NIP pengganti
                di kolom NIP.
              </span>
            </label>
          )}
          <div className="mt-4">
            <span className="mb-1 block text-sm font-semibold text-gray-700">
              Tanda tangan pengawas
            </span>
            {values[SIGNATURE_KEY] && !signing ? (
              <div className="flex flex-wrap items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={values[SIGNATURE_KEY]}
                  alt="Tanda tangan pengawas"
                  className="h-20 rounded-lg border border-gray-200 bg-white"
                />
                <button type="button" onClick={() => setSigning(true)} className="btn btn-secondary">
                  Ganti
                </button>
                <button
                  type="button"
                  onClick={() => setValues({ ...values, [SIGNATURE_KEY]: "" })}
                  className="btn btn-secondary"
                >
                  Hapus
                </button>
              </div>
            ) : signing ? (
              <div className="md:max-w-md">
                <SignaturePad
                  submitLabel="Pakai tanda tangan ini"
                  onCancel={() => setSigning(false)}
                  onSubmit={(png) => {
                    setValues({ ...values, [SIGNATURE_KEY]: png });
                    setSigning(false);
                  }}
                />
              </div>
            ) : (
              <button type="button" onClick={() => setSigning(true)} className="btn btn-secondary">
                Tanda tangan
              </button>
            )}
            <span className="mt-1 block text-xs text-gray-400">
              Muncul di berita acara dan daftar hadir bila templatenya memakai {"{{%TTD_PENGAWAS}}"}. Klik Simpan setelah menandatangani.
            </span>
          </div>
          <button
            type="button"
            onClick={saveForm}
            disabled={busy !== null}
            className="btn btn-secondary mt-4"
          >
            {busy === "save" ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Simpan
          </button>
        </section>
      )}

      {/* ABSEN */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Absen Siswa</h2>
        {!attendance ? (
          <p className="mt-4 text-sm text-gray-500">Memuat...</p>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-[auto_1fr]">
            <div className="flex flex-col items-center gap-3 rounded-xl bg-gray-50 p-4">
              <QrImage value={attendance.qr} size="220px" className="rounded-lg bg-white" />
              <div className="text-center">
                <p className="text-xs font-semibold text-gray-500">Kode absen</p>
                <p className="font-mono text-3xl font-bold tracking-[0.3em] text-gray-900">
                  {attendance.code}
                </p>
              </div>
              <button type="button" onClick={rotate} className="btn btn-secondary text-xs">
                <RefreshCw size={14} /> Ganti kode
              </button>
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-gray-700">
                  Hadir {attendance.hadir} dari {attendance.total} siswa
                </p>
                <DocButtons kind="ABSENSI" enabled={form?.hasAbsensiTemplate ?? false} busy={busy} onMake={makeDocument} />
              </div>
              {form && !form.hasAbsensiTemplate && (
                <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  Admin belum mengaktifkan template daftar hadir.
                </p>
              )}
              <div className="max-h-96 overflow-y-auto rounded-xl border border-gray-100">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-gray-50 text-xs text-gray-500">
                    <tr>
                      <th className="px-4 py-2">Nama</th>
                      <th className="px-4 py-2">Kelas</th>
                      <th className="px-4 py-2 text-right">Absen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {attendance.rows.map((r) => (
                      <tr key={r.studentId}>
                        <td className="px-4 py-2">
                          <p className="font-semibold text-gray-900">{r.name}</p>
                          <p className="text-xs text-gray-400">{r.nisn}</p>
                        </td>
                        <td className="px-4 py-2 text-gray-600">{r.className}</td>
                        <td className="px-4 py-2 text-right">
                          {r.signedAt ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                              <CheckCircle2 size={14} /> {timeOf(r.signedAt)}
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-gray-300">Belum</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* BERITA ACARA */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-gray-900">Berita Acara</h2>
        {!form ? (
          <p className="mt-4 text-sm text-gray-500">Memuat...</p>
        ) : !form.hasBeritaAcaraTemplate ? (
          <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Admin belum mengaktifkan template berita acara.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-gray-500">
              Data ujian (mata pelajaran, waktu, jumlah hadir, dll.) terisi otomatis.
              Lengkapi kolom di bawah.
            </p>
            {form.fields.length === 0 && (
              <p className="text-sm text-gray-500">Template ini tidak punya kolom isian tambahan.</p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {form.fields.map((name) => (
                <label key={name} className={isLongField(name) ? "md:col-span-2" : ""}>
                  <span className="mb-1 block text-sm font-semibold text-gray-700">
                    {humanizeField(name)}
                  </span>
                  {isLongField(name) ? (
                    <textarea
                      rows={4}
                      value={values[name] ?? ""}
                      onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                    />
                  ) : (
                    <input
                      value={values[name] ?? ""}
                      onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={saveForm}
                disabled={busy !== null}
                className="btn btn-secondary"
              >
                {busy === "save" ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Simpan isian
              </button>
              <DocButtons kind="BERITA_ACARA" enabled busy={busy} onMake={makeDocument} />
            </div>
            <div className="rounded-xl border border-teal-100 bg-teal-50 p-3">
              <button
                type="button"
                disabled={!form?.hasAbsensiTemplate || busy !== null}
                onClick={makeCombined}
                className="btn btn-primary"
              >
                {busy === "GABUNGAN-pdf" ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <FileText size={16} />
                )}
                Simpan PDF Gabungan (Berita Acara + Daftar Hadir)
              </button>
              <p className="mt-2 text-xs text-teal-900">
                Satu file untuk dicetak: berita acara lalu daftar hadir.
                {!form?.hasAbsensiTemplate && " Aktifkan template daftar hadir di menu admin dulu."}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
