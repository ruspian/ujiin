import { useCallback, useEffect, useRef, useState } from "react";

type Options = {
  endTime: Date | string;
  serverTime: Date | string;
  /** Dipanggil saat waktu habis. Boleh berganti tiap render. */
  onExpire: () => void;
};

/**
 * Sisa waktu dihitung dari DEADLINE + selisih jam server, bukan dikurangi per
 * detik. Interval dibekukan saat app/tab di background, sehingga timer lama
 * bisa menampilkan sisa waktu yang lebih banyak dari kenyataan.
 */
export function useExamClock({ endTime, serverTime, onExpire }: Options) {
  const [timeLeft, setTimeLeft] = useState<number>(() => {
    const difference =
      new Date(endTime).getTime() - new Date(serverTime).getTime();
    return difference > 0 ? Math.floor(difference / 1000) : 0;
  });

  const deadlineRef = useRef(new Date(endTime).getTime());
  const clockOffsetRef = useRef(0);
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  });

  /** Selaraskan dengan jam server (dari heartbeat). */
  const syncWithServer = useCallback(
    (serverNowIso: string, remainingSeconds: number) => {
      const serverNow = new Date(serverNowIso).getTime();
      clockOffsetRef.current = serverNow - Date.now();
      deadlineRef.current = serverNow + remainingSeconds * 1000;
    },
    [],
  );

  useEffect(() => {
    // selaraskan jam: selisih jam server vs jam HP saat halaman dimuat
    clockOffsetRef.current = new Date(serverTime).getTime() - Date.now();

    let timer: ReturnType<typeof setInterval> | null = null;
    const tick = () => {
      const left = Math.max(
        0,
        Math.floor(
          (deadlineRef.current - (Date.now() + clockOffsetRef.current)) / 1000,
        ),
      );
      setTimeLeft(left);
      if (left <= 0) {
        if (timer) clearInterval(timer);
        setTimeout(() => onExpireRef.current(), 0);
      }
    };

    tick();
    timer = setInterval(tick, 1000);
    return () => {
      if (timer) clearInterval(timer);
    };
    // hanya saat mount: serverTime/endTime awal tidak berubah selama ujian
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { timeLeft, syncWithServer };
}
