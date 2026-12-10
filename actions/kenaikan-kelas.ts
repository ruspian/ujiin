"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function prosesKenaikanKelas(
  studentIds: string[],
  action: "NAIK_KELAS" | "LULUS",
  targetClassId?: string,
  classAsalId?: string,
) {
  const session = await auth();

  if (!session || session.user.role !== "ADMIN") {
    return { success: false, message: "Akses ditolak!" };
  }

  if (
    !Array.isArray(studentIds) ||
    studentIds.length === 0 ||
    studentIds.length > 2000
  ) {
    return { success: false, message: "Pilih siswa terlebih dahulu!" };
  }

  try {
    if (action === "NAIK_KELAS") {
      // Dulu tanpa kelas tujuan, aksi tidak berbuat apa-apa tapi dilaporkan berhasil.
      if (!targetClassId) {
        return { success: false, message: "Pilih kelas tujuan!" };
      }
      const target = await prisma.class.findUnique({
        where: { id: targetClassId },
        select: { id: true, level: true },
      });
      if (!target) {
        return { success: false, message: "Kelas tujuan tidak ditemukan!" };
      }
      const below = await prisma.student.count({
        where: {
          id: { in: studentIds },
          status: "ACTIVE",
          class: { level: { gte: target.level } },
        },
      });
      if (below > 0) {
        return {
          success: false,
          message: `${below} siswa sudah berada di tingkat yang sama atau lebih tinggi dari kelas tujuan. Periksa lagi kelas asal dan tujuan.`,
        };
      }
    } else if (action === "LULUS") {
      // Hanya tingkat tertinggi yang boleh diluluskan (mencegah salah pilih kelas).
      const top = await prisma.class.findFirst({
        orderBy: { level: "desc" },
        select: { level: true },
      });
      const notFinal = await prisma.student.count({
        where: {
          id: { in: studentIds },
          status: "ACTIVE",
          class: { level: { lt: top?.level ?? 0 } },
        },
      });
      if (notFinal > 0) {
        return {
          success: false,
          message: `${notFinal} siswa belum berada di tingkat tertinggi, jadi tidak bisa diluluskan. Pilih kelas yang benar.`,
        };
      }
    } else {
      return { success: false, message: "Aksi tidak dikenal!" };
    }

    // Hanya siswa AKTIF yang diproses: siswa yang sudah lulus/keluar tidak ikut
    // berubah (mis. tombol ditekan dua kali, atau daftar di layar sudah usang).
    // Bila kelas asal diketahui, siswa yang sudah dipindah kelas juga dilewati
    // (mencegah naik dua tingkat dari daftar yang usang).
    const activeOnly = {
      id: { in: studentIds },
      status: "ACTIVE" as const,
      ...(classAsalId ? { classId: classAsalId } : {}),
    };

    let processed = 0;
    if (action === "LULUS") {
      // Data siswa & riwayat ujiannya tetap tersimpan; hanya statusnya berubah
      // sehingga tidak bisa login lagi dan tidak muncul di daftar kelas aktif.
      const res = await prisma.student.updateMany({
        where: activeOnly,
        data: { status: "GRADUATED" },
      });
      processed = res.count;
    } else if (targetClassId) {
      const res = await prisma.student.updateMany({
        where: activeOnly,
        data: { classId: targetClassId },
      });
      processed = res.count;
    }

    revalidatePath("/admin/kenaikan-kelas");
    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");

    if (processed === 0) {
      return {
        success: false,
        message: "Tidak ada siswa aktif yang diproses (mungkin sudah lulus/dipindah).",
      };
    }
    const skipped = studentIds.length - processed;
    const verb = action === "LULUS" ? "diluluskan" : "dinaikkan kelasnya";
    return {
      success: true,
      message:
        `${processed} siswa berhasil ${verb}.` +
        (skipped > 0 ? ` ${skipped} dilewati karena sudah tidak aktif.` : ""),
    };
  } catch (error) {
    console.error("ERROR_KENAIKAN_KELAS:", error);
    return { success: false, message: "Gagal memproses aksi." };
  }
}

/**
 * Membatalkan proses kenaikan kelas/kelulusan yang baru saja dijalankan
 * (salah pilih kelas). Hanya mengembalikan siswa yang masih berada di kondisi
 * hasil proses tersebut.
 */
export async function batalkanKenaikanKelas(
  studentIds: string[],
  action: "NAIK_KELAS" | "LULUS",
  classAsalId: string,
  targetClassId?: string,
) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return { success: false, message: "Akses ditolak!" };
  }
  if (!Array.isArray(studentIds) || studentIds.length === 0 || studentIds.length > 2000) {
    return { success: false, message: "Tidak ada siswa untuk dibatalkan." };
  }
  if (!classAsalId) return { success: false, message: "Kelas asal tidak diketahui!" };

  try {
    const res =
      action === "LULUS"
        ? await prisma.student.updateMany({
            where: { id: { in: studentIds }, status: "GRADUATED", classId: classAsalId },
            data: { status: "ACTIVE" },
          })
        : await prisma.student.updateMany({
            where: { id: { in: studentIds }, status: "ACTIVE", classId: targetClassId ?? "" },
            data: { classId: classAsalId },
          });

    revalidatePath("/admin/kenaikan-kelas");
    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");

    if (res.count === 0) {
      return { success: false, message: "Tidak ada siswa yang bisa dikembalikan." };
    }
    return { success: true, message: `${res.count} siswa dikembalikan seperti semula.` };
  } catch (error) {
    console.error("ERROR_BATAL_KENAIKAN_KELAS:", error);
    return { success: false, message: "Gagal membatalkan proses." };
  }
}
