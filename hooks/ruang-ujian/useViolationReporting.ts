"use client";

import { useEffect, useRef } from "react";

const WEB_THROTTLE_MS = 2000;

type Reporter = (jenis: string, source: "web" | "android") => void;

/**
 * Pelaporan pelanggaran ke mesin sinkronisasi.
 * - Web: maksimal 1 pelanggaran per 2 detik (satu kejadian sering memicu banyak event).
 * - Android: tidak dibatasi, tiap kejadian penting; antrean dikirim berurutan oleh mesin sinkronisasi.
 */
export const useViolationReporting = (report: Reporter) => {
  const isThrottled = useRef(false);

  const reportWeb = (jenis: string) => {
    if (isThrottled.current) return;
    isThrottled.current = true;
    setTimeout(() => {
      isThrottled.current = false;
    }, WEB_THROTTLE_MS);
    report(jenis, "web");
  };

  const reportNative = (jenis: string) => report(jenis, "android");

  return { reportWeb, reportNative };
};

/** Pelanggaran dari aplikasi Android (fokus hilang, split-screen, screenshot, dll.). */
export const useNativeViolations = (isNative: boolean, reportNative: (jenis: string) => void) => {
  const reportRef = useRef(reportNative);
  useEffect(() => {
    reportRef.current = reportNative;
  });

  useEffect(() => {
    if (!isNative) return;

    const onNativeViolation = (e: Event) => {
      const jenis = (e as CustomEvent<{ jenis?: string }>).detail?.jenis;
      if (jenis) reportRef.current(String(jenis));
    };
    window.addEventListener("ujiin-native-violation", onNativeViolation);

    try {
      window.UjiinNative?.examReady?.();
      const pending = JSON.parse(window.UjiinNative?.drainViolations?.() ?? "[]");
      if (Array.isArray(pending)) {
        pending.forEach((j) => reportRef.current(String(j)));
      }
    } catch (error) {
      console.error(error);
    }

    return () => window.removeEventListener("ujiin-native-violation", onNativeViolation);
  }, [isNative]);
};
