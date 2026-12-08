"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { examCall } from "@/lib/exam-api";

/** Saat dibuka: keluar bila sesi sudah selesai/dibatalkan. Juga memblokir tombol back. */
export const useSessionGuards = (attemptId: string) => {
  const router = useRouter();

  useEffect(() => {
    examCall<{ success: boolean; status?: string }>({ type: "status", attemptId }, 10_000)
      .then((res) => {
        if (res.success && res.status === "CHEATED") {
          router.replace("/siswa?error=pelanggaran");
        } else if (res.success && res.status === "SUBMITTED") {
          router.replace("/siswa?error=sudah_selesai");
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
    return () => window.removeEventListener("popstate", handlePopState);
    // hanya saat pertama dimuat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
