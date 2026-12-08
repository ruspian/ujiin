"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

const STALE_AFTER_MS = 20_000;

const formatClock = (ms: number) =>
  new Date(ms).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export default function AutoRefresh({
  interval = 5000,
}: {
  interval?: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const wasPending = useRef(false);

  const refreshNow = useCallback(() => {
    startTransition(() => router.refresh());
  }, [router]);

  // Waktu "terakhir diperbarui" dicatat saat data baru selesai dimuat
  useEffect(() => {
    if (wasPending.current && !isPending) setUpdatedAt(Date.now());
    wasPending.current = isPending;
  }, [isPending]);

  useEffect(() => {
    // tarik data terbaru berkala; tab yang tersembunyi dilewati
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshNow();
    }, interval);

    // HP pengawas yang layarnya mati / pindah aplikasi: timer ditahan browser,
    // jadi segarkan seketika saat halaman kembali terlihat atau jaringan pulih
    const onWake = () => {
      if (document.visibilityState === "visible") refreshNow();
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    window.addEventListener("online", onWake);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("online", onWake);
    };
  }, [interval, refreshNow]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  const stale =
    updatedAt !== null && now !== null && now - updatedAt > STALE_AFTER_MS;

  return (
    <div
      className={`fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-lg print:hidden ${
        stale
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-gray-200 bg-white text-gray-600"
      }`}
      role="status"
    >
      <span>
        {stale
          ? "Data mungkin belum terbaru"
          : updatedAt
            ? `Diperbarui ${formatClock(updatedAt)}`
            : "Memuat data..."}
      </span>
      <button
        type="button"
        onClick={refreshNow}
        disabled={isPending}
        className="flex items-center gap-1 rounded-full bg-teal-600 px-2.5 py-1 text-white hover:bg-teal-700 disabled:opacity-60"
      >
        <RefreshCw size={12} className={isPending ? "animate-spin" : ""} />
        Segarkan
      </button>
    </div>
  );
}
