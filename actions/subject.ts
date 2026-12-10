"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

interface AssignmentPayload {
  classId: string;
  teacherId: string;
}

export async function createSubject(formData: FormData) {
  const session = await auth();

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const name = formData.get("name") as string;
  const religionId = (formData.get("religionId") as string) || null;
  const shortName = ((formData.get("shortName") as string) || "").trim().slice(0, 20) || null;
  const assignmentsRaw = formData.get("assignments") as string;

  if (!name || !assignmentsRaw) {
    return {
      success: false,
      message: "Data nama atau plot guru tidak lengkap!",
    };
  }

  try {
    const assignments: AssignmentPayload[] = JSON.parse(assignmentsRaw);

    // Cek apakah Mapel sudah ada
    const existingSubject = await prisma.subject.findFirst({
      where: { name: { equals: name.trim(), mode: "insensitive" } },
    });

    // Mapel sudah ada: boleh menambah kelas baru, tetapi tidak diam-diam
    // menimpa guru yang sudah mengampu kelas itu (ubah lewat Edit).
    if (existingSubject) {
      const current = await prisma.subjectAssignment.findMany({
        where: { subjectId: existingSubject.id },
        select: { classId: true, teacherId: true },
      });
      const takenBy = new Map(current.map((a) => [a.classId, a.teacherId]));
      const clash = assignments.filter(
        (a) => takenBy.has(a.classId) && takenBy.get(a.classId) !== a.teacherId,
      );
      if (clash.length > 0) {
        return {
          success: false,
          message: `Mapel "${existingSubject.name}" sudah ada dan ${clash.length} kelas sudah diampu guru lain. Ubah lewat tombol Edit pada mapel tersebut.`,
        };
      }
    }

    let subjectId = existingSubject?.id;

    await prisma.$transaction(async (tx) => {
      if (!existingSubject) {
        const newSubject = await tx.subject.create({
          data: {
            name: name.trim(),
            shortName,
            religionId: religionId,
          },
        });
        subjectId = newSubject.id;
      }

      for (const item of assignments) {
        await tx.subjectAssignment.upsert({
          where: {
            subjectId_classId: {
              subjectId: subjectId as string,
              classId: item.classId,
            },
          },
          update: {
            teacherId: item.teacherId,
          },
          create: {
            subjectId: subjectId as string,
            classId: item.classId,
            teacherId: item.teacherId,
          },
        });
      }
    });

    revalidatePath("/admin/master/mapel");
    return {
      success: true,
      message: "Mata pelajaran & jadwal berhasil disimpan!",
    };
  } catch (error) {
    console.error("CREATE_SUBJECT_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan saat menyimpan data!",
    };
  }
}

export async function updateSubject(formData: FormData) {
  const session = await auth();

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const id = formData.get("id") as string;
  const name = formData.get("name") as string;
  const religionId = (formData.get("religionId") as string) || null;
  const shortName = ((formData.get("shortName") as string) || "").trim().slice(0, 20) || null;
  const assignmentsRaw = formData.get("assignments") as string;

  if (!id || !name || !assignmentsRaw) {
    return { success: false, message: "Data tidak lengkap!" };
  }

  try {
    const assignments: AssignmentPayload[] = JSON.parse(assignmentsRaw);

    const existingSubject = await prisma.subject.findFirst({
      where: { name: { equals: name.trim(), mode: "insensitive" } },
    });

    if (existingSubject && existingSubject.id !== id) {
      return { success: false, message: "Nama mata pelajaran sudah dipakai!" };
    }

    await prisma.$transaction(async (tx) => {
      await tx.subject.update({
        where: { id },
        data: {
          name: name.trim(),
          shortName,
          religionId,
        },
      });

      await tx.subjectAssignment.deleteMany({
        where: { subjectId: id },
      });

      if (assignments.length > 0) {
        await tx.subjectAssignment.createMany({
          data: assignments.map((item) => ({
            subjectId: id,
            classId: item.classId,
            teacherId: item.teacherId,
          })),
        });
      }
    });

    revalidatePath("/admin/master/mapel");
    return { success: true, message: "Mata pelajaran berhasil diperbarui!" };
  } catch (error) {
    console.error("UPDATE_SUBJECT_ERROR:", error);
    return {
      success: false,
      message: "Terjadi kesalahan saat memperbarui data!",
    };
  }
}

export async function deleteSubject(id: string) {
  const session = await auth();

  if (!session || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  try {
    const [exams, questions] = await Promise.all([
      prisma.exam.count({ where: { subjectId: id } }),
      prisma.question.count({ where: { subjectId: id } }),
    ]);
    if (exams > 0 || questions > 0) {
      return {
        success: false,
        message: `Mapel masih dipakai: ${exams} jadwal ujian dan ${questions} soal. Hapus atau pindahkan dulu.`,
      };
    }

    await prisma.subject.delete({
      where: { id },
    });

    revalidatePath("/admin/master/mapel");
    return { success: true, message: "Mata pelajaran berhasil dihapus!" };
  } catch (error) {
    console.error("DELETE_SUBJECT_ERROR:", error);
    return { success: false, message: "Gagal menghapus mata pelajaran!" };
  }
}
