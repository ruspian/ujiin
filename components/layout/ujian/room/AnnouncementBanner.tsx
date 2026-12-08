import { Megaphone } from "lucide-react";
import type { Announcement } from "@/hooks/ruang-ujian/useSupervisorHeartbeat";

type AnnouncementBannerProps = { announcement: Announcement; onDismiss: () => void };

/** Pengumuman pengawas: tampil sebagai banner sampai ditutup siswa. */
export default function AnnouncementBanner({ announcement, onDismiss }: AnnouncementBannerProps) {
  return (
    <div
      role="alert"
      className="shrink-0 z-20 flex items-start gap-3 bg-amber-500 px-4 py-3 text-white shadow-md"
    >
      <Megaphone size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold opacity-90">Pengumuman Pengawas</p>
        <p className="text-sm font-bold wrap-break-words">{announcement.text}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-lg bg-white/20 px-3 py-1 text-xs font-bold hover:bg-white/30"
      >
        Tutup
      </button>
    </div>
  );
}
