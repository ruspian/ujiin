"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

/** Status koneksi browser, dengan notifikasi saat terputus/tersambung. */
export const useOnlineStatus = (): boolean => {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    Promise.resolve().then(() => {
      setIsOnline(navigator.onLine);
    });

    const handleOnline = () => {
      setIsOnline(true);
      toast.success("Koneksi internet terhubung kembali!");
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.error("Koneksi terputus! Tenang, jawaban tetap disimpan di HP.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return isOnline;
};
