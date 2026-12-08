"use client";

import { useEffect } from "react";
import { useExamStore } from "@/store/useExamStore";

/** Cegah tab ditutup tidak sengaja saat masih ada jawaban/pelanggaran yang belum terkirim. */
export const useUnsentWorkGuard = () => {
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      const s = useExamStore.getState();
      if (s.seq > s.syncedSeq || s.violations.length > 0 || s.submitRequested) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
};
