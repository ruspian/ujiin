"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Send } from "lucide-react";
import { setNilaiDibagikan } from "@/actions/penilaian";
import { useConfirm } from "@/hooks/useConfirm";

type Props = { examId: string; releasedAt: string | null };

/** Tombol guru: bagikan nilai ke siswa atau tarik kembali. */
export default function BagikanNilaiButton({ examId, releasedAt }: Props) {
  const router = useRouter();
  const { confirm, dialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const released = releasedAt !== null;

  const run = async (release: boolean, force = false) => {
    setBusy(true);
    try {
      const res = await setNilaiDibagikan(examId, release, force);
      if ("needsConfirm" in res && res.needsConfirm) {
        const ok = await confirm({
          title: "Bagikan nilai sekarang?",
          message: res.message,
          confirmLabel: "Ya, bagikan",
          tone: "warning",
        });
        if (ok) return await run(release, true);
        return;
      }
      if (!res.success) return toast.error(res.message);
      toast.success(res.message);
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const onClick = async () => {
    if (
      released &&
      !(await confirm({
        title: "Tarik kembali nilai?",
        message: "Siswa tidak lagi bisa melihat nilai ini.",
        confirmLabel: "Ya, tarik nilai",
        tone: "warning",
      }))
    ) {
      return;
    }
    run(!released);
  };

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      {dialog}
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold shadow-sm transition-all active:scale-95 disabled:opacity-60 ${
          released
            ? "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
            : "bg-teal-600 text-white hover:bg-teal-700"
        }`}
      >
        {busy ? (
          <Loader2 size={16} className="animate-spin" />
        ) : released ? (
          <EyeOff size={16} />
        ) : (
          <Send size={16} />
        )}
        {released ? "Tarik nilai" : "Bagikan nilai ke siswa"}
      </button>
      <p className="flex items-center gap-1 text-xs text-gray-500">
        <Eye size={12} />
        {released ? "Nilai sudah dibagikan ke siswa" : "Siswa belum bisa melihat nilai"}
      </p>
    </div>
  );
}
