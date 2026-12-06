import { useEffect, useRef } from "react";

/**
 * Pelanggaran yang dideteksi aplikasi Android (fokus hilang, split-screen,
 * screenshot, dll.), termasuk yang menumpuk sebelum halaman siap.
 */
export function useNativeViolations(
  enabled: boolean,
  onViolation: (jenis: string) => void,
) {
  const onViolationRef = useRef(onViolation);
  useEffect(() => {
    onViolationRef.current = onViolation;
  });

  useEffect(() => {
    if (!enabled) return;

    const onNativeViolation = (e: Event) => {
      const jenis = (e as CustomEvent<{ jenis?: string }>).detail?.jenis;
      if (jenis) onViolationRef.current(String(jenis));
    };
    window.addEventListener("ujiin-native-violation", onNativeViolation);

    try {
      window.UjiinNative?.examReady?.();
      const pending = JSON.parse(window.UjiinNative?.drainViolations?.() ?? "[]");
      if (Array.isArray(pending)) {
        pending.forEach((j) => onViolationRef.current(String(j)));
      }
    } catch (error) {
      console.error(error);
    }

    return () =>
      window.removeEventListener("ujiin-native-violation", onNativeViolation);
  }, [enabled]);
}
