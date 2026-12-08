"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardCheck, X, QrCode, Keyboard, CheckCircle2 } from "lucide-react";
import { cekKodeAbsen, kirimAbsen } from "@/actions/berita-acara";
import QrScanner from "@/components/layout/shared/QrScanner";
import SignaturePad from "@/components/layout/shared/SignaturePad";

type Step = "closed" | "scan" | "sign" | "done";
type Mode = "qr" | "kode";

/** Tombol "Absen" di portal siswa: scan QR / ketik kode -> tanda tangan -> kirim. */
export default function AbsenSiswa() {
  const [step, setStep] = useState<Step>("closed");
  const [mode, setMode] = useState<Mode>("qr");
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [info, setInfo] = useState<{ title: string; subject: string; alreadySigned: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const close = () => {
    setStep("closed");
    setMode("qr");
    setCode("");
    setTyped("");
    setInfo(null);
    setBusy(false);
  };

  const check = async (input: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await cekKodeAbsen(input);
      if (!res.success || !res.code) {
        toast.error(res.message ?? "Kode absen tidak valid.");
        return;
      }
      if (res.alreadySigned) {
        toast.info("Anda sudah absen untuk ujian ini.");
        close();
        return;
      }
      setCode(res.code);
      setInfo({ title: res.title ?? "", subject: res.subject ?? "", alreadySigned: false });
      setStep("sign");
    } finally {
      setBusy(false);
    }
  };

  const send = async (signature: string) => {
    setBusy(true);
    try {
      const res = await kirimAbsen(code, signature);
      if (!res.success) {
        toast.error(res.message);
        return;
      }
      setStep("done");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setStep("scan")}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-teal-600 bg-white px-4 py-3.5 text-base font-bold text-teal-700 transition-all hover:bg-teal-50 active:scale-[0.98]"
      >
        <ClipboardCheck size={20} /> Absen Kehadiran
      </button>

      {step !== "closed" && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="max-h-[95vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                {step === "scan" && "Absen Kehadiran"}
                {step === "sign" && "Tanda Tangan"}
                {step === "done" && "Absen Berhasil"}
              </h2>
              <button type="button" aria-label="Tutup" onClick={close} className="rounded-full p-2 text-gray-400 hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            {step === "scan" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1">
                  <button
                    type="button"
                    onClick={() => setMode("qr")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold ${mode === "qr" ? "bg-white text-teal-700 shadow-sm" : "text-gray-500"}`}
                  >
                    <QrCode size={16} /> Scan QR
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("kode")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold ${mode === "kode" ? "bg-white text-teal-700 shadow-sm" : "text-gray-500"}`}
                  >
                    <Keyboard size={16} /> Ketik Kode
                  </button>
                </div>

                {mode === "qr" ? (
                  <>
                    <QrScanner onScan={check} paused={busy} />
                    <p className="text-center text-sm text-gray-500">
                      Arahkan kamera ke QR absen yang ditampilkan pengawas.
                    </p>
                  </>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      check(typed);
                    }}
                    className="space-y-3"
                  >
                    <input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value.toUpperCase())}
                      maxLength={12}
                      autoComplete="off"
                      autoCapitalize="characters"
                      placeholder="KODE ABSEN"
                      className="w-full rounded-xl border border-gray-300 px-4 py-3.5 text-center font-mono text-2xl font-bold tracking-[0.3em] text-gray-900 outline-none focus:border-teal-600"
                    />
                    <button
                      type="submit"
                      disabled={busy || typed.trim().length < 6}
                      className="w-full rounded-xl bg-teal-600 px-4 py-3.5 text-base font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                    >
                      {busy ? "Memeriksa..." : "Lanjut"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {step === "sign" && info && (
              <div className="space-y-4">
                <div className="rounded-xl bg-teal-50 p-3 text-sm text-teal-900">
                  <p className="font-bold">{info.title}</p>
                  <p>{info.subject}</p>
                </div>
                <SignaturePad onSubmit={send} onCancel={close} submitting={busy} />
              </div>
            )}

            {step === "done" && (
              <div className="space-y-4 py-4 text-center">
                <CheckCircle2 size={56} className="mx-auto text-emerald-500" />
                <p className="text-sm text-gray-600">
                  Tanda tangan Anda sudah terkirim ke daftar hadir.
                </p>
                <button
                  type="button"
                  onClick={close}
                  className="w-full rounded-xl bg-teal-600 px-4 py-3 text-base font-bold text-white hover:bg-teal-700"
                >
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
