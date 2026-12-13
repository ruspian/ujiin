"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import AutoRefresh from "@/components/layout/shared/AutoRefresh";
import MonitoringStats from "@/components/layout/monitoring/detail/MonitoringStats";
import StudentStatusTable from "@/components/layout/monitoring/detail/StudentStatusTable";
import type { MonitoringLiveData } from "@/lib/monitoring-snapshot";

const POLL_INTERVAL_MS = 10_000;

type Props = {
  examId: string;
  /** Data dari server saat halaman dimuat (dan saat halaman di-revalidate setelah aksi pengawas). */
  initial: MonitoringLiveData;
  /** Bagian tetap yang disisipkan di antara kartu ringkasan dan tabel (form pengumuman, tambah waktu). */
  children?: ReactNode;
};

/**
 * Ringkasan dan tabel siswa yang diperbarui lewat endpoint ringan, bukan dengan
 * merender ulang seluruh halaman di server tiap beberapa detik.
 */
export default function MonitoringLive({ examId, initial, children }: Props) {
  const router = useRouter();
  const [fetched, setFetched] = useState<MonitoringLiveData | null>(null);
  const requestSeq = useRef(0);

  // Yang lebih baru menang: hasil polling, atau data segar dari server setelah sebuah aksi
  // (reset sesi, tambah waktu) me-revalidate halaman.
  const data =
    fetched && fetched.generatedAt > initial.generatedAt ? fetched : initial;

  const refresh = useCallback(async () => {
    const seq = ++requestSeq.current;
    const response = await fetch(
      `/api/guru/monitoring/${encodeURIComponent(examId)}`,
      {
        cache: "no-store",
        credentials: "same-origin",
      },
    );
    if (response.status === 401) {
      // sesi login habis: biarkan proxy mengarahkan ke halaman login
      router.refresh();
      throw new Error("Sesi habis");
    }
    if (!response.ok) throw new Error(`Gagal memuat (${response.status})`);
    const next = (await response.json()) as MonitoringLiveData;
    // abaikan jawaban lama yang tiba setelah permintaan yang lebih baru
    if (seq === requestSeq.current) setFetched(next);
  }, [examId, router]);

  return (
    <>
      <AutoRefresh
        interval={POLL_INTERVAL_MS}
        active={!data.finished}
        onRefresh={refresh}
      />
      <MonitoringStats stats={data.stats} />
      {children}
      <StudentStatusTable examId={examId} rows={data.rows} />
    </>
  );
}
