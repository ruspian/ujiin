import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  STUDENT_COOKIE,
  readStudentSession,
  verifyStudentSession,
} from "@/lib/student-session";
import {
  isCurrentSession,
  touchStudentSession,
} from "@/lib/student-login-session";

/**
 * Siswa yang sedang login, atau null. Cookie harus bertanda tangan sah, dan
 * akun harus masih ACTIVE (siswa yang dinonaktifkan/lulus langsung kehilangan
 * akses, tidak menunggu cookie 12 jam habis).
 */
export async function getStudentAuth() {
  const cookieStore = await cookies();

  const info = await readStudentSession(cookieStore.get(STUDENT_COOKIE)?.value);
  if (!info) return null;

  const student = await prisma.student.findUnique({
    where: { id: info.studentId },
    include: { class: true, religion: true },
  });

  if (!student || student.status !== "ACTIVE") return null;
  // login di perangkat lain menggantikan sesi ini
  if (!isCurrentSession(student.sessionId, info.sid)) return null;

  await touchStudentSession(student.id, student.sessionSeenAt);
  return student;
}

/**
 * Versi ringan: hanya memverifikasi tanda tangan cookie, TANPA query database.
 * Dipakai endpoint yang dipanggil sangat sering selama ujian (heartbeat,
 * simpan jawaban) supaya beban database tidak berlipat saat banyak siswa.
 * Pemeriksaan status akun dilakukan saat halaman ujian dibuka.
 */
export async function getStudentIdFromSession(): Promise<string | null> {
  const cookieStore = await cookies();
  return verifyStudentSession(cookieStore.get(STUDENT_COOKIE)?.value);
}

/**
 * Pemeriksaan ringan (satu baca by primary key) untuk endpoint heartbeat:
 * false bila sesi cookie ini sudah digantikan login di perangkat lain.
 */
export async function isStudentSessionCurrent(): Promise<boolean> {
  const cookieStore = await cookies();
  const info = await readStudentSession(cookieStore.get(STUDENT_COOKIE)?.value);
  if (!info) return false;
  const row = await prisma.student.findUnique({
    where: { id: info.studentId },
    select: { sessionId: true },
  });
  return !!row && isCurrentSession(row.sessionId, info.sid);
}
