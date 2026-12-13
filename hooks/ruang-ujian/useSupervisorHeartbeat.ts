"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { examCall, UnauthorizedError } from "@/lib/exam-api";
import type { useExamSync } from "@/hooks/useExamSync";

type Sync = ReturnType<typeof useExamSync>;

export type Announcement = { text: string; at: string };

type HeartbeatRes = {
  success: boolean;
  status?: string;
  remainingSeconds?: number;
  serverTime?: string;
  announcement?: Announcement | null;
};

type Options = {
  attemptId: string;
  sync: Sync;
  /** Jarak antar heartbeat (ms), dari pengaturan server. */
  heartbeatMs: number;
  /** Terapkan jam & sisa waktu dari server ke timer. */
  onServerClock: (serverTimeIso: string, remainingSeconds: number) => void;
  /** Server menyatakan waktu habis. */
  onTimeUp: () => void;
};

/**
 * Heartbeat: sinkron waktu server, deteksi sesi yang ditutup/di-reset guru, dan menerima
 * pengumuman pengawas (satu pengumuman hanya tampil sekali). Memakai fetch dengan batas waktu
 * sendiri, jadi tidak ikut tertahan oleh request lain yang sedang macet.
 */
export const useSupervisorHeartbeat = ({ attemptId, sync, heartbeatMs, onServerClock, onTimeUp }: Options) => {
  const router = useRouter();
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const lastAnnouncementRef = useRef("");

  // selalu pakai versi terbaru tanpa memulai ulang interval
  const latest = useRef({ sync, onServerClock, onTimeUp });
  useEffect(() => {
    latest.current = { sync, onServerClock, onTimeUp };
  });

  useEffect(() => {
    let stopped = false;

    const showAnnouncementOnce = (next: Announcement) => {
      if (next.at === lastAnnouncementRef.current) return;
      lastAnnouncementRef.current = next.at;
      try {
        const key = `ujiin-ann-${attemptId}`;
        if (sessionStorage.getItem(key) !== next.at) {
          sessionStorage.setItem(key, next.at);
          setAnnouncement(next);
        }
      } catch {
        setAnnouncement(next);
      }
    };

    const beat = async () => {
      try {
        const r = await examCall<HeartbeatRes>({ type: "heartbeat", attemptId }, 10_000);
        if (stopped || !r || !r.success) return;

        latest.current.sync.noteContact();

        if (r.status === "CHEATED") {
          router.replace("/siswa?error=pelanggaran");
          return;
        }
        if (r.status === "SUBMITTED") {
          router.replace("/siswa?error=sudah_selesai");
          return;
        }

        if (r.serverTime && typeof r.remainingSeconds === "number") {
          latest.current.onServerClock(r.serverTime, r.remainingSeconds);
          if (r.remainingSeconds <= 0) latest.current.onTimeUp();
        }

        if (r.announcement) showAnnouncementOnce(r.announcement);

        // koneksi terbukti hidup: dorong apa pun yang masih tertunda
        void latest.current.sync.flush();
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          latest.current.sync.noteContact();
          toast.error("Sesi login berakhir. Silakan login ulang.");
          router.replace("/login-siswa");
        }
        // selain itu: offline, timer lokal tetap jalan
      }
    };

    const interval = setInterval(beat, heartbeatMs);
    window.addEventListener("online", beat);
    return () => {
      stopped = true;
      clearInterval(interval);
      window.removeEventListener("online", beat);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, heartbeatMs]);

  return { announcement, dismissAnnouncement: () => setAnnouncement(null) };
};
