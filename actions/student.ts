"use server";

import { generateQrToken, makeQrLoginPayload } from "@/lib/qr-login";
import { prisma } from "@/lib/prisma";
import { requireRole, ACCESS_DENIED } from "@/lib/require-role";
import { revalidatePath } from "next/cache";
import { classSchema, updateClassSchema } from "@/schemas/studentSchema";
import bcryptjs from "bcryptjs";
import { generateRandomPassword } from "@/lib/generateRandomPassword";
import { assignRandomSessions } from "@/lib/session-assign";
import { nameKey, validateStudentRows } from "@/lib/student-import";

export async function createStudent(formData: FormData) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  const rawData = Object.fromEntries(formData.entries());

  const studentValidation = classSchema.safeParse(rawData);

  if (!studentValidation.success) {
    return {
      success: false,
      message: studentValidation.error.issues[0].message,
    };
  }

  const { nisn, name, classId, religionId } = studentValidation.data;

  try {
    const existingStudent = await prisma.student.findUnique({
      where: { nisn },
    });

    if (existingStudent) {
      return { success: false, message: "NISN sudah terdaftar!" };
    }

    await prisma.student.create({
      data: { nisn, name, classId, religionId },
    });

    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");

    return { success: true, message: "Data siswa berhasil ditambahkan!" };
  } catch (error) {
    console.error("CREATE_STUDENT_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

export async function updateStudent(formData: FormData) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  const rawData = Object.fromEntries(formData.entries());

  const studentValidation = updateClassSchema.safeParse(rawData);
  if (!studentValidation.success) {
    return {
      success: false,
      message: studentValidation.error.issues[0].message,
    };
  }

  const { id, nisn, name, classId, religionId } = studentValidation.data;

  try {
    const existingStudent = await prisma.student.findUnique({
      where: { nisn },
    });

    if (existingStudent && existingStudent.id !== id) {
      return {
        success: false,
        message: "Siswa dengan NISN tersebut sudah ada!",
      };
    }

    await prisma.student.update({
      where: { id },
      data: { nisn, name, classId, religionId },
    });

    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");
    return { success: true, message: "Data siswa berhasil diperbarui!" };
  } catch (error) {
    console.error("UPDATE_STUDENT_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan pada server!" };
  }
}

/** Mengembalikan siswa alumni/keluar ke status aktif (mis. salah diluluskan). */
export async function aktifkanKembaliSiswa(id: string) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  if (!id) return { success: false, message: "ID siswa tidak valid!" };

  try {
    const { count } = await prisma.student.updateMany({
      where: { id, status: { not: "ACTIVE" } },
      data: { status: "ACTIVE" },
    });
    if (count === 0) return { success: false, message: "Siswa sudah aktif atau tidak ditemukan." };

    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");
    return { success: true, message: "Siswa diaktifkan kembali." };
  } catch (error) {
    console.error("AKTIFKAN_SISWA_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

export async function deleteStudent(id: string) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  if (!id) return { success: false, message: "ID siswa tidak valid!" };

  try {
    // Cek apakah siswa udah pernah ngerjain ujian
    const attemptsCount = await prisma.attempt.count({
      where: { studentId: id },
    });

    if (attemptsCount > 0) {
      return {
        success: false,
        message: "Gagal! Siswa ini sudah memiliki riwayat ujian.",
      };
    }

    await prisma.student.delete({ where: { id } });

    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");
    return { success: true, message: "Data siswa berhasil dihapus!" };
  } catch (error) {
    console.error("DELETE_STUDENT_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan saat menghapus siswa!",
    };
  }
}

export async function importStudents(
  studentsData: {
    nisn: string;
    name: string;
    className: string;
    religion: string;
  }[],
) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  if (!studentsData || studentsData.length === 0) {
    return { success: false, message: "File Excel kosong atau format salah!" };
  }

  try {
    const [getClasses, getReligions] = await Promise.all([
      prisma.class.findMany({ select: { id: true, name: true } }),
      prisma.religion.findMany({ select: { id: true, name: true } }),
    ]);

    const classMap = new Map(getClasses.map((c) => [nameKey(c.name), c.id]));
    const religionMap = new Map(getReligions.map((r) => [nameKey(r.name), r.id]));
    const existingStudents = await prisma.student.findMany({
      select: { nisn: true },
    });

    const { validStudents, errors } = validateStudentRows(studentsData, {
      classMap,
      religionMap,
      existingNisn: new Set(existingStudents.map((s) => s.nisn)),
    });

    // Masukkan ke database
    if (validStudents.length > 0) {
      await prisma.student.createMany({
        data: validStudents,
        skipDuplicates: true, // skip jika ada duplikat
      });
    }

    revalidatePath("/admin/master/siswa");
    revalidatePath("/admin/master/kelas");

    return {
      success: true,
      message: `Berhasil import ${validStudents.length} siswa. ${
        errors.length > 0 ? `Gagal memproses ${errors.length} baris.` : ""
      }`,
      errors,
    };
  } catch (error) {
    console.error("IMPORT_STUDENT_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan pada server saat import!",
    };
  }
}
export async function randomizeSessions(formData: FormData) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  const classId = formData.get("classId") as string;
  const totalSessions = parseInt(formData.get("totalSessions") as string);
  const room = (formData.get("room") as string) || null;

  if (!classId || !totalSessions || totalSessions < 1) {
    return {
      success: false,
      message: "Pilih kelas dan jumlah sesi dengan benar!",
    };
  }

  try {
    const students = await prisma.student.findMany({
      where: { classId, status: "ACTIVE" },
      select: { id: true },
    });

    if (students.length === 0) {
      return { success: false, message: "Tidak ada siswa di kelas ini!" };
    }

    // acak urutan siswa, lalu update sesi dan ruangnya
    const updates = assignRandomSessions(
      students.map((s) => s.id),
      totalSessions,
    ).map(({ id, session }) =>
      prisma.student.update({ where: { id }, data: { session, room } }),
    );

    // Eksekusi
    await prisma.$transaction(updates);

    revalidatePath("/admin/master/siswa");
    return {
      success: true,
      message: `Berhasil mengacak dan membagi ${students.length} siswa ke dalam ${totalSessions} sesi!`,
    };
  } catch (error) {
    console.error("RANDOMIZE_SESSION_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan saat mengacak sesi!" };
  }
}

export async function resetSessions(formData: FormData) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  const classId = formData.get("classId") as string;

  if (!classId) {
    return { success: false, message: "Pilih kelas terlebih dahulu!" };
  }

  try {
    await prisma.student.updateMany({
      where: { classId },
      data: {
        session: null,
        room: null,
      },
    });

    revalidatePath("/admin/master/siswa");
    return {
      success: true,
      message:
        "Berhasil mereset! Semua siswa di kelas ini tidak memiliki sesi ujian.",
    };
  } catch (error) {
    console.error("RESET_SESSION_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan saat mereset sesi!" };
  }
}

type CardRow = {
  name: string;
  nisn: string;
  className: string;
  password: string;
  qr: string;
  session: string;
  room: string;
};

type CardStudent = {
  id: string;
  name: string;
  nisn: string;
  session: string | null;
  room: string | null;
  class: { name: string };
};

async function issueCard(student: CardStudent): Promise<CardRow> {
  const rawPassword = generateRandomPassword(6);
  const hashedPassword = await bcryptjs.hash(rawPassword, 10);
  // QR ikut diganti: kartu lama (password + QR) tidak berlaku lagi
  const qrToken = generateQrToken();

  await prisma.student.update({
    where: { id: student.id },
    data: { password: hashedPassword, cardPrintedAt: new Date(), qrToken },
  });

  return {
    name: student.name,
    nisn: student.nisn,
    className: student.class.name,
    password: rawPassword,
    qr: makeQrLoginPayload(qrToken),
    session: student.session || "-",
    room: student.room || "-",
  };
}

async function activeAcademicYear(): Promise<string> {
  try {
    const aktif = await prisma.academicYear.findFirst({
      where: { active: true },
    });
    return aktif?.year ?? "";
  } catch {
    // kartu tetap bisa dicetak tanpa tahun
    return "";
  }
}

/**
 * Siapkan kartu ujian satu kelas. Default: hanya siswa yang belum pernah
 * dicetak kartunya yang mendapat password baru, kartu lama tetap berlaku.
 * `resetAll` mengganti password semua siswa kelas itu.
 */
export async function prepareExamCards(classId: string, resetAll = false) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  try {
    const students = await prisma.student.findMany({
      where: {
        classId,
        status: "ACTIVE",
        ...(resetAll ? {} : { cardPrintedAt: null }),
      },
      include: { class: true },
      orderBy: { name: "asc" },
    });

    if (students.length === 0) {
      const adaSiswa = await prisma.student.count({
        where: { classId, status: "ACTIVE" },
      });
      return {
        success: false,
        message: adaSiswa
          ? "Semua siswa kelas ini sudah punya kartu. Cetak per siswa dari Data Siswa, atau pilih ganti password semua."
          : "Tidak ada siswa!",
      };
    }

    const cards: CardRow[] = [];
    for (const student of students) cards.push(await issueCard(student));

    return {
      success: true,
      data: cards,
      tahunPelajaran: await activeAcademicYear(),
      message: "Kartu ujian berhasil disiapkan dengan PIN baru!",
    };
  } catch (error) {
    console.error("PREPARE_EXAM_CARDS_ERROR:", error);
    return { success: false, message: "Kesalahan pada server!" };
  }
}

/** Kartu satu siswa. Password siswa itu diganti baru (kartu lamanya tidak berlaku). */
export async function prepareStudentCard(studentId: string) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  try {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: { class: true },
    });
    if (!student) return { success: false, message: "Siswa tidak ditemukan!" };

    return {
      success: true,
      data: [await issueCard(student)],
      tahunPelajaran: await activeAcademicYear(),
      message: "Kartu ujian berhasil disiapkan dengan PIN baru!",
    };
  } catch (error) {
    console.error("PREPARE_STUDENT_CARD_ERROR:", error);
    return { success: false, message: "Kesalahan pada server!" };
  }
}

export async function resetStudentPassword(formData: FormData) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  const id = formData.get("id") as string;

  if (!id) return { success: false, message: "ID Siswa tidak valid!" };

  try {
    const rawPassword = generateRandomPassword(6);
    const hashedPassword = await bcryptjs.hash(rawPassword, 10);

    await prisma.student.update({
      where: { id },
      // reset password = kartu lama dianggap bocor: QR lama dinonaktifkan
      data: {
        password: hashedPassword,
        cardPrintedAt: new Date(),
        qrToken: null,
      },
    });

    revalidatePath("/admin/master/siswa");

    return {
      success: true,
      message: `Berhasil direset!`,
      newPassword: rawPassword,
    };
  } catch (error) {
    console.error("RESET_PASSWORD_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan server!",
    };
  }
}
