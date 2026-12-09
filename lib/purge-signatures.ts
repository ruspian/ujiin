import { prisma } from "@/lib/prisma";
import { SIGNATURE_KEY } from "@/lib/doc-fields";

export type PurgeResult = { attendances: number; supervisors: number };

/**
 * Hapus gambar tanda tangan (siswa di daftar hadir, pengawas di berita acara) milik
 * semester yang lebih lama dari `activatedYearId`. Catatan "sudah absen" dan jam
 * absennya tetap ada; hanya gambarnya yang dikosongkan. Dokumen lama yang dibuat
 * ulang setelah ini tampil tanpa gambar tanda tangan.
 *
 * "Lebih lama" = dibuat lebih dulu daripada tahun ajaran yang diaktifkan, sehingga
 * mengaktifkan kembali semester lama tidak menghapus data semester yang lebih baru.
 */
export async function purgeSignaturesOlderThan(activatedYearId: string): Promise<PurgeResult> {
  const target = await prisma.academicYear.findUnique({
    where: { id: activatedYearId },
    select: { createdAt: true },
  });
  if (!target) return { attendances: 0, supervisors: 0 };

  const older = await prisma.academicYear.findMany({
    where: { id: { not: activatedYearId }, createdAt: { lt: target.createdAt } },
    select: { id: true },
  });
  const yearIds = older.map((y) => y.id);
  if (yearIds.length === 0) return { attendances: 0, supervisors: 0 };

  const attendances = await prisma.attendance.updateMany({
    where: { exam: { academicYearId: { in: yearIds } }, NOT: { signature: "" } },
    data: { signature: "" },
  });

  const reports = await prisma.beritaAcara.findMany({
    where: { exam: { academicYearId: { in: yearIds } } },
    select: { id: true, data: true },
  });
  const withSignature = reports.filter(
    (r) => r.data && typeof r.data === "object" && SIGNATURE_KEY in (r.data as object),
  );
  await prisma.$transaction(
    withSignature.map((r) => {
      const { [SIGNATURE_KEY]: _removed, ...rest } = r.data as Record<string, unknown>;
      return prisma.beritaAcara.update({ where: { id: r.id }, data: { data: rest as object } });
    }),
  );

  return { attendances: attendances.count, supervisors: withSignature.length };
}
