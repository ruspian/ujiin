"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

const STALE_AFTER_MS = 20_000;
/** Tanpa sentuhan/gerakan/ketikan selama ini, pembaruan otomatis berhenti. */
const IDLE_AFTER_MS = 5 * 60_000;
const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "scroll",
  "touchstart",
  "wheel",
] as const;

const formatClock = (ms: number) =>
  new Date(ms).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export default function AutoRefresh({
  interval = 5000,
  active = true,
  idleAfter = IDLE_AFTER_MS,
}: {
  interval?: number;
  /** false bila tidak ada lagi yang perlu dipantau (mis. ujian sudah selesai semua). */
  active?: boolean;
  idleAfter?: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const wasPending = useRef(false);
  const [idlePaused, setIdlePaused] = useState(false);
  const idlePausedRef = useRef(false);
  const lastActivityRef = useRef(0); // diisi saat efek mulai

  const refreshNow = useCallback(() => {
    startTransition(() => router.refresh());
  }, [router]);

  // Waktu "terakhir diperbarui" dicatat saat data baru selesai dimuat
  useEffect(() => {
    if (wasPending.current && !isPending) setUpdatedAt(Date.now());
    wasPending.current = isPending;
  }, [isPending]);

  const setPaused = useCallback((value: boolean) => {
    idlePausedRef.current = value;
    setIdlePaused(value);
  }, []);

  useEffect(() => {
    // tidak ada yang perlu dipantau lagi: tanpa timer dan tanpa pendengar apa pun
    if (!active) return;

    lastActivityRef.current = Date.now();

    // tarik data terbaru berkala; tab tersembunyi dan tab yang lama tidak disentuh dilewati
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible" || idlePausedRef.current)
        return;
      if (Date.now() - lastActivityRef.current > idleAfter) {
        setPaused(true);
        return;
      }
      refreshNow();
    }, interval);

    // pengawas menyentuh layar lagi: lanjutkan dan segarkan seketika
    const onActivity = () => {
      lastActivityRef.current = Date.now();
      if (idlePausedRef.current) {
        setPaused(false);
        refreshNow();
      }
    };

    // HP pengawas yang layarnya mati / pindah aplikasi: timer ditahan browser,
    // jadi segarkan seketika saat halaman kembali terlihat atau jaringan pulih
    const onWake = () => {
      if (document.visibilityState !== "visible") return;
      lastActivityRef.current = Date.now();
      setPaused(false);
      refreshNow();
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);
    for (const name of ACTIVITY_EVENTS) {
      window.addEventListener(name, onActivity, { passive: true });
    }

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
      for (const name of ACTIVITY_EVENTS)
        window.removeEventListener(name, onActivity);
    };
  }, [active, interval, idleAfter, refreshNow, setPaused]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  const stale =
    active &&
    !idlePaused &&
    updatedAt !== null &&
    now !== null &&
    now - updatedAt > STALE_AFTER_MS;
  const stopped = !active;

  return (
    <div
      className={`fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-lg print:hidden ${
        stale
          ? "border-red-200 bg-red-50 text-red-700"
          : idlePaused
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : "border-gray-200 bg-white text-gray-600"
      }`}
      role="status"
    >
      <span>
        {stopped
          ? "Ujian selesai, pembaruan otomatis berhenti"
          : idlePaused
            ? "Pembaruan dijeda karena tidak ada aktivitas"
            : stale
              ? "Data mungkin belum terbaru"
              : updatedAt
                ? `Diperbarui ${formatClock(updatedAt)}`
                : "Memuat data..."}
      </span>
      <button
        type="button"
        onClick={() => {
          lastActivityRef.current = Date.now();
          setPaused(false);
          refreshNow();
        }}
        disabled={isPending}
        className="flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1 text-white hover:bg-teal-700 disabled:opacity-60"
      >
        <RefreshCw size={12} className={isPending ? "animate-spin" : ""} />
        {idlePaused ? "Lanjutkan" : "Segarkan"}
      </button>
    </div>
  );
}
