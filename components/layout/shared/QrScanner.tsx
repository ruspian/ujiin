"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, Loader2 } from "lucide-react";

type QrScannerProps = {
  /** Dipanggil sekali per pemindaian berhasil; scanner berhenti sampai `paused` kembali false. */
  onScan: (text: string) => void;
  paused?: boolean;
};

const SCAN_INTERVAL_MS = 120;

/** Pemindai QR memakai kamera belakang. Tidak butuh pustaka native, jalan di Chrome & WebView. */
export default function QrScanner({ onScan, paused = false }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onScanRef = useRef(onScan);
  const pausedRef = useRef(paused);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    onScanRef.current = onScan;
    pausedRef.current = paused;
  }, [onScan, paused]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (
        video &&
        canvas &&
        !pausedRef.current &&
        video.readyState >= video.HAVE_ENOUGH_DATA
      ) {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, w, h);
            const image = ctx.getImageData(0, 0, w, h);
            const found = jsQR(image.data, w, h, {
              inversionAttempts: "dontInvert",
            });
            if (found?.data) onScanRef.current(found.data);
          }
        }
      }
      timer = setTimeout(tick, SCAN_INTERVAL_MS);
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Kamera tidak didukung di perangkat/browser ini. Gunakan kode manual.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setReady(true);
        tick();
      } catch {
        setError("Kamera tidak bisa dipakai. Izinkan akses kamera, atau gunakan kode manual.");
      }
    };

    start();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  if (error) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl bg-gray-100 p-6 text-center text-sm text-gray-600">
        <Camera size={28} className="text-gray-400" />
        {error}
      </div>
    );
  }

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black">
      <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
      <canvas ref={canvasRef} className="hidden" />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-white">
          <Loader2 className="animate-spin" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-white/80" />
    </div>
  );
}
