import type { Prisma } from "@prisma/client";
import { MAX_EXTRA_MINUTES_TOTAL } from "@/lib/exam-config";

/**
 * Jadwal yang tampil di daftar monitoring pengawas: yang sedang berlangsung,
 * ditambah jadwal yang jam selesainya sudah lewat tetapi masih ada siswa
 * yang sedang mengerjakan dengan tambahan waktu dari pengawas.
 * Tambahan waktu dibatasi MAX_EXTRA_MINUTES_TOTAL, jadi jadwal tidak
 * tampil selamanya; setelah siswa terakhir selesai/terkumpul jadwal hilang.
 */
/** Jadwal tampil sebelum mulai supaya pengawas sempat membuat/membagikan token. */
export const MONITORING_LEAD_MINUTES = 30;

export const monitoringWindow = (now: Date): Prisma.ExamWhereInput => ({
  startTime: { lte: new Date(now.getTime() + MONITORING_LEAD_MINUTES * 60_000) },
  OR: [
    { endTime: { gte: now } },
    {
      endTime: {
        gte: new Date(now.getTime() - MAX_EXTRA_MINUTES_TOTAL * 60_000),
      },
      attempts: { some: { status: "ONGOING", extraSeconds: { gt: 0 } } },
    },
  ],
});
