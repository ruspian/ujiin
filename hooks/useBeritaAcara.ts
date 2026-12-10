"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  buildExamDocument,
  getAttendanceState,
  getBeritaAcaraForm,
  hapusAbsenSiswa,
  rotateAttendanceCode,
  tandaiHadirManual,
  saveBeritaAcaraData,
} from "@/actions/berita-acara";
import { downloadDocx, downloadPdfFromDocx } from "@/lib/docx-pdf-client";
import { REPLACEMENT_KEY, SIGNATURE_KEY } from "@/lib/doc-fields";
import type { AttendanceState, BeritaAcaraFormState, DocumentFormat } from "@/types/berita-acara";
import { useConfirm } from "@/hooks/useConfirm";

const POLL_MS = 8000;

type BusyKey = "save" | `doc-${DocumentFormat}` | null;

/** State halaman berita acara: absen siswa (dipolling), isian form, tanda tangan, unduh dokumen. */
export const useBeritaAcara = (examId: string) => {
  const { confirm, dialog } = useConfirm();
  const [attendance, setAttendance] = useState<AttendanceState | null>(null);
  const [form, setForm] = useState<BeritaAcaraFormState | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<BusyKey>(null);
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
      if (!res.success) {
        toast.error("Gagal memuat berita acara. Muat ulang halaman.");
        return;
      }
      setForm(res);
      setValues(res.values);
      setReplaced(!!res.values[REPLACEMENT_KEY]);
    });
  }, [examId]);

  const setValue = (key: string, value: string) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const resetValue = (key: string) =>
    setValues((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const toggleReplaced = (checked: boolean) => {
    setReplaced(checked);
    if (!checked) setValue(REPLACEMENT_KEY, "");
  };

  const applySignature = (png: string) => {
    setValue(SIGNATURE_KEY, png);
    setSigning(false);
  };

  const rotateCode = async () => {
    const ok = await confirm({
      title: "Ganti kode absen?",
      message: "Kode dan QR yang lama tidak berlaku lagi. Siswa yang belum absen harus memakai kode baru.",
      confirmLabel: "Ya, ganti kode",
      tone: "warning",
    });
    if (!ok) return;
    const res = await rotateAttendanceCode(examId);
    if (!res.success) {
      toast.error(res.message);
      return;
    }
    toast.success(res.message);
    refreshAttendance();
  };

  const markPresent = async (studentId: string, name: string) => {
    const ok = await confirm({
      title: `Catat ${name} hadir?`,
      message: "Dicatat sebagai hadir tanpa tanda tangan. Tanda tangan bisa dibubuhkan manual di dokumen cetak.",
      confirmLabel: "Ya, catat hadir",
    });
    if (!ok) return;
    const res = await tandaiHadirManual(examId, studentId);
    if (res.success) toast.success(res.message);
    else toast.error(res.message);
    refreshAttendance();
  };

  const removeAttendance = async (studentId: string, name: string) => {
    const ok = await confirm({
      title: `Hapus absen ${name}?`,
      message: "Tanda tangan siswa dihapus dan ia dianggap belum hadir. Siswa bisa absen ulang.",
      confirmLabel: "Ya, hapus absen",
      tone: "danger",
    });
    if (!ok) return;
    const res = await hapusAbsenSiswa(examId, studentId);
    if (res.success) toast.success(res.message);
    else toast.error(res.message);
    refreshAttendance();
  };

  const save = async () => {
    // jangan simpan sebelum isian lama selesai dimuat (bisa menimpa data yang ada)
    if (!form) return toast.error("Halaman masih memuat, tunggu sebentar lalu coba lagi.");
    setBusy("save");
    try {
      const res = await saveBeritaAcaraData(examId, values);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
    } finally {
      setBusy(null);
    }
  };

  /** Berita acara + daftar hadir dalam satu dokumen, diunduh sebagai PDF atau Word. */
  const downloadDocument = async (format: DocumentFormat) => {
    if (!form) return toast.error("Halaman masih memuat, tunggu sebentar lalu coba lagi.");
    setBusy(`doc-${format}`);
    try {
      // simpan isian terbaru dulu supaya dokumen memuat yang sedang diketik
      const saved = await saveBeritaAcaraData(examId, values);
      if (!saved.success) return toast.error(saved.message);
      const doc = await buildExamDocument(examId);
      if (!doc.success) return toast.error(doc.message);
      if (format === "pdf") await downloadPdfFromDocx(doc.base64, doc.fileName);
      else downloadDocx(doc.base64, doc.fileName);
      toast.success(format === "pdf" ? "PDF tersimpan." : "File Word tersimpan.");
    } catch (error) {
      console.error(error);
      const detail = error instanceof Error && error.message ? ` (${error.message})` : "";
      toast.error(`Gagal membuat dokumen${detail}. Coba lagi.`);
    } finally {
      setBusy(null);
    }
  };

  return {
    attendance,
    form,
    values,
    setValue,
    resetValue,
    busy,
    replaced,
    toggleReplaced,
    signing,
    setSigning,
    applySignature,
    rotateCode,
    markPresent,
    removeAttendance,
    dialog,
    save,
    downloadDocument,
  };
};
