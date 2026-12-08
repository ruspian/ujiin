import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { StaffUser } from "@/lib/api-v1";

export type Ctx = { user: StaffUser; segs: string[]; q: URLSearchParams };

/** Siapa saja yang boleh memantau/mengelola ujian ini (pembuat/pengawas, atau admin). */
export const examScope = (u: StaffUser): Prisma.ExamWhereInput =>
  u.role === "ADMIN" ? {} : { OR: [{ supervisorId: u.id }, { authorId: u.id }] };

/** `yearId` kosong = tahun ajaran aktif, "all" = semua. Mengembalikan data tahunnya (atau null = tanpa filter). */
export async function pickYear(q: URLSearchParams) {
  const yid = q.get("yearId");
  if (yid === "all") return null;
  return prisma.academicYear.findFirst({
    where: yid ? { id: yid } : { active: true },
    select: { id: true, year: true, semester: true },
  });
}
