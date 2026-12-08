"use client";

import { useEffect, useRef, useState } from "react";
import { initialSecondsLeft, secondsRemaining } from "@/lib/exam-room";

type Options = {
  endTime: Date | string;
  serverTime: Date | string;
  /** Dipanggil saat waktu habis. */
  onExpire: () => void;
};

/**
 * Timer berbasis DEADLINE + selisih jam server, bukan dikurangi per detik.
 * Interval dibekukan saat app/tab di background, jadi timer yang dikurangi per detik
 * bisa menampilkan sisa waktu lebih banyak dari kenyataan.
 */
export const useExamTimer = ({ endTime, serverTime, onExpire }: Options) => {
  const [timeLeft, setTimeLeft] = useState(() => initialSecondsLeft(endTime, serverTime));
  const deadlineRef = useRef(new Date(endTime).getTime());
  const clockOffsetRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const expireRef = useRef(onExpire);

  useEffect(() => {
    expireRef.current = onExpire;
  });

  // selaraskan jam: selisih jam server vs jam HP saat halaman dimuat
  useEffect(() => {
    clockOffsetRef.current = new Date(serverTime).getTime() - Date.now();
    // hanya saat pertama dimuat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const tick = () => {
      const left = secondsRemaining(deadlineRef.current, clockOffsetRef.current, Date.now());
      setTimeLeft(left);
      if (left <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        setTimeout(() => expireRef.current(), 0);
      }
    };

    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  /** Pakai jam dan sisa waktu dari server (heartbeat) sebagai acuan baru. */
  const syncWithServer = (serverNowIso: string, remainingSeconds: number) => {
    const serverNow = new Date(serverNowIso).getTime();
    clockOffsetRef.current = serverNow - Date.now();
    deadlineRef.current = serverNow + remainingSeconds * 1000;
  };

  return { timeLeft, syncWithServer };
};
