import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { examCall } from "@/lib/exam-api";
import { useExamStore } from "@/store/useExamStore";

/**
 * Penjaga sesi ruang ujian saat halaman dibuka:
 * - cek status sesi (sudah selesai/dicurangi -> keluar),
 * - blok tombol back,
 * - cegah tab ditutup tidak sengaja saat masih ada data belum terkirim.
 */
export function useExamSessionGuard(
  attemptId: string,
  onClosed: (reason: "CHEATED" | "SUBMITTED") => void,
) {
  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  });

  useEffect(() => {
    examCall<{ success: boolean; status?: string }>(
      { type: "status", attemptId },
      10_000,
    )
      .then((res) => {
        if (res.success && res.status === "CHEATED") {
          onClosedRef.current("CHEATED");
        } else if (res.success && res.status === "SUBMITTED") {
          onClosedRef.current("SUBMITTED");
        }
      })
      .catch(() => {
        // offline saat membuka: abaikan, mesin sinkronisasi akan menyusul
      });

    window.history.pushState(null, "", window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, "", window.location.href);
      toast.error("Tidak diperkenankan untuk kembali ke halaman sebelumnya!");
    };
    window.addEventListener("popstate", handlePopState);

    const warnBeforeUnload = (e: BeforeUnloadEvent) => {
      const s = useExamStore.getState();
      if (s.seq > s.syncedSeq || s.violations.length > 0 || s.submitRequested) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", warnBeforeUnload);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", warnBeforeUnload);
    };
  }, [attemptId]);
}
