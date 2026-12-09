"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser } from "lucide-react";
import { exportSize, inkBounds, padBounds } from "@/lib/signature-crop";

type SignaturePadProps = {
  /** Dipanggil saat siswa menekan "Kirim" dengan PNG transparan (data URL). */
  onSubmit: (dataUrl: string) => void;
  onCancel?: () => void;
  submitting?: boolean;
  /** Teks tombol kirim (bawaan "Kirim"). */
  submitLabel?: string;
};

const EXPORT_WIDTH = 360;
const EXPORT_HEIGHT = 135;
const MIN_INK_POINTS = 25; // coretan terlalu pendek dianggap belum tanda tangan

/** Kanvas tanda tangan (sentuh / mouse) dengan tombol hapus dan kirim. */
export default function SignaturePad({ onSubmit, onCancel, submitting = false, submitLabel = "Kirim" }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const points = useRef(0);
  const [hasInk, setHasInk] = useState(false);

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111827";
  }, []);

  useEffect(() => {
    setup();
  }, [setup]);

  const position = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = position(e);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !last.current) return;
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    const now = position(e);
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(now.x, now.y);
    ctx.stroke();
    last.current = now;
    points.current += 1;
    if (!hasInk && points.current >= MIN_INK_POINTS) setHasInk(true);
  };

  const end = () => {
    drawing.current = false;
    last.current = null;
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    points.current = 0;
    setHasInk(false);
  };

  const submit = () => {
    const source = canvasRef.current;
    if (!source || !hasInk) return;
    // Pangkas ruang kosong di sekeliling coretan lalu skalakan, supaya tanda tangan
    // kecil tetap terbaca besar di dokumen dan berkasnya kecil.
    const sourceCtx = source.getContext("2d");
    if (!sourceCtx) return;
    const ink = inkBounds(
      sourceCtx.getImageData(0, 0, source.width, source.height).data,
      source.width,
      source.height,
    );
    if (!ink) return;
    const area = padBounds(ink, source.width, source.height);
    const { width, height } = exportSize(area, EXPORT_WIDTH, EXPORT_HEIGHT);
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(source, area.x, area.y, area.w, area.h, 0, 0, width, height);
    onSubmit(out.toDataURL("image/png"));
  };

  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border-2 border-dashed border-gray-300 bg-white">
        <canvas
          ref={canvasRef}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          className="block h-44 w-full touch-none rounded-xl"
          aria-label="Area tanda tangan"
        />
        {!hasInk && (
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-gray-300">
            Tanda tangan di sini
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={clear}
          disabled={submitting}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <Eraser size={16} /> Hapus
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-xl border border-gray-300 px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Batal
          </button>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={!hasInk || submitting}
          className="flex-1 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? "Mengirim..." : submitLabel}
        </button>
      </div>
    </div>
  );
}
