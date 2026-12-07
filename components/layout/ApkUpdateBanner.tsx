"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  needsUpdate,
  pickUpdateUrl,
  type AppUpdateInfo,
} from "@/lib/app-update";

type Pending = { url: string };

/** Pita pemberitahuan di portal siswa bila ada versi aplikasi Android yang lebih baru. */
export default function ApkUpdateBanner() {
  const [pending, setPending] = useState<Pending | null>(null);

  useEffect(() => {
    const native = window.UjiinNative;
    if (!native?.getVersionCode) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/app-update");
        if (!res.ok) return;
        const info = (await res.json()) as AppUpdateInfo;
        const current = native.getVersionCode?.() ?? 0;
        if (!needsUpdate(current, info)) return;
        const url = pickUpdateUrl(info, native.getInstaller?.() ?? "");
        if (alive && url) setPending({ url });
      } catch {
        // tanpa internet: abaikan, cek lagi saat halaman dibuka berikutnya
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!pending) return null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4">
      <div className="text-sm text-teal-900">
        <p className="font-bold">Versi baru aplikasi tersedia</p>
        <p>Perbarui agar semua fitur ujian berjalan dengan benar.</p>
      </div>
      <button
        type="button"
        onClick={() => window.UjiinNative?.openUpdateUrl?.(pending.url)}
        className="btn btn-primary shrink-0"
      >
        <Download size={16} /> Perbarui
      </button>
    </div>
  );
}
