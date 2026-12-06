import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { examCall, UnauthorizedError } from "@/lib/exam-api";
import { HEARTBEAT_INTERVAL_MS } from "@/lib/exam-config";

export type HeartbeatRes = {
  success: boolean;
  status?: string;
  serverTime?: string;
  remainingSeconds?: number;
  announcement?: { text: string; at: string } | null;
};

type Handlers = {
  /** Server menjawab: koneksi terbukti hidup. */
  onContact: () => void;
  onClosed: (reason: "CHEATED" | "SUBMITTED") => void;
  onUnauthorized: () => void;
  /** Selaraskan jam lokal dengan jam server. */
  onServerTime: (serverTime: string, remainingSeconds: number) => void;
  onExpire: () => void;
  onAnnouncement: (announcement: { text: string; at: string }) => void;
  onFlush: () => void;
};

/**
 * Heartbeat: sinkron waktu server + deteksi sesi yang ditutup/di-reset guru.
 * Memakai fetch dengan batas waktu sendiri, jadi tidak ikut tertahan oleh
 * request lain yang sedang macet.
 */
export function useExamHeartbeat(attemptId: string, handlers: Handlers) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });
  const lastAnnouncementRef = useRef("");

  useEffect(() => {
    let stopped = false;

    const beat = async () => {
      const h = handlersRef.current;
      try {
        const r = await examCall<HeartbeatRes>(
          { type: "heartbeat", attemptId },
          10_000,
        );
        if (stopped || !r || !r.success) return;

        h.onContact();

        if (r.status === "CHEATED" || r.status === "SUBMITTED") {
          h.onClosed(r.status);
          return;
        }

        if (r.serverTime && typeof r.remainingSeconds === "number") {
          h.onServerTime(r.serverTime, r.remainingSeconds);
          if (r.remainingSeconds <= 0) h.onExpire();
        }

        // satu pengumuman hanya tampil sekali
        if (r.announcement && r.announcement.at !== lastAnnouncementRef.current) {
          lastAnnouncementRef.current = r.announcement.at;
          try {
            const key = `ujiin-ann-${attemptId}`;
            if (sessionStorage.getItem(key) !== r.announcement.at) {
              sessionStorage.setItem(key, r.announcement.at);
              h.onAnnouncement(r.announcement);
            }
          } catch {
            h.onAnnouncement(r.announcement);
          }
        }

        // koneksi terbukti hidup: dorong apa pun yang masih tertunda
        h.onFlush();
      } catch (error) {
        if (error instanceof UnauthorizedError) {
          h.onContact();
          toast.error("Sesi login berakhir. Silakan login ulang.");
          h.onUnauthorized();
        }
        // selain itu: offline, timer lokal tetap jalan
      }
    };

    const interval = setInterval(beat, HEARTBEAT_INTERVAL_MS);
    window.addEventListener("online", beat);
    return () => {
      stopped = true;
      clearInterval(interval);
      window.removeEventListener("online", beat);
    };
  }, [attemptId]);
}
