import { participantWhere } from "@/lib/exam-participants";
import { prisma } from "@/lib/prisma";
import { BLANK_SIGNATURE, type TemplateData } from "@/lib/doc-template";
import { isValidSignature } from "@/lib/attendance-code";
import {
  REPLACEMENT_KEY,
  SIGNATURE_KEY,
  SERVER_FIELDS,
  LOCKED_AUTO,
  STUDENT_LOOP_NAME,
  resolveSupervisorName,
} from "@/lib/doc-fields";

const TIME_ZONE = "Asia/Makassar";

const fmt = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("id-ID", { timeZone: TIME_ZONE, ...options }).format(date);

const unique = (values: (string | null | undefined)[]): string[] => [
  ...new Set(values.map((v) => (v ?? "").trim()).filter(Boolean)),
];

export type AttendanceRow = {
  studentId: string;
  name: string;
  nisn: string;
  className: string;
  signedAt: Date | null;
};

/** Peserta ujian (siswa aktif di kelas jadwal; mapel agama hanya untuk agamanya) + status absen. */
export async function loadExamRoster(
  examId: string,
  opts: { signatures: boolean } = { signatures: false },
) {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    include: {
      subject: { select: { name: true, religionId: true } },
      examType: { select: { name: true } },
      academicYear: { select: { year: true, semester: true } },
      supervisor: { select: { name: true } },
      classes: { select: { id: true, name: true } },
      participants: { select: { id: true } },
      beritaAcara: { select: { data: true } },
    },
  });
  if (!exam) return null;

  const students = await prisma.student.findMany({
    where: {
      status: "ACTIVE",
      classId: { in: exam.classes.map((c) => c.id) },
      ...participantWhere(exam.participants),
      ...(exam.subject.religionId ? { religionId: exam.subject.religionId } : {}),
    },
    select: {
      id: true,
      name: true,
      nisn: true,
      room: true,
      session: true,
      class: { select: { name: true } },
    },
    orderBy: [{ class: { name: "asc" } }, { name: "asc" }],
    take: 3000,
  });

  // tanda tangan berukuran besar: hanya dimuat saat dokumen dibuat
  const attendances = await prisma.attendance.findMany({
    where: { examId },
    select: {
      studentId: true,
      signedAt: true,
      signature: opts.signatures,
    },
  });
  const byStudent = new Map<
    string,
    { studentId: string; signedAt: Date; signature?: string }
  >(attendances.map((a) => [a.studentId, a]));
  return { exam, students, byStudent };
}

/** Nilai untuk semua penanda {{...}} dari data server (+ isian berita acara pengawas). */
export async function buildExamDocData(
  examId: string,
  opts: { applyOverrides?: boolean; signatures?: boolean } = {},
): Promise<TemplateData | null> {
  const { applyOverrides = true, signatures = true } = opts;
  const loaded = await loadExamRoster(examId, { signatures });
  if (!loaded) return null;
  const { exam, students, byStudent } = loaded;

  const school = await prisma.schoolProfile.findFirst();

  const hadir = students.filter((s) => byStudent.has(s.id));
  const absen = students.filter((s) => !byStudent.has(s.id));

  const custom =
    exam.beritaAcara?.data && typeof exam.beritaAcara.data === "object"
      ? (exam.beritaAcara.data as Record<string, unknown>)
      : {};

  const rows = students.map((s, i) => {
    const att = byStudent.get(s.id);
    return {
      NO: i + 1,
      NAMA: s.name,
      NISN: s.nisn,
      KELAS: s.class.name,
      RUANG: s.room ?? "",
      SESI: s.session ?? "",
      STATUS: att ? "Hadir" : "Tidak hadir",
      JAM_HADIR: att ? fmt(att.signedAt, { hour: "2-digit", minute: "2-digit" }) : "",
      TTD: att?.signature || BLANK_SIGNATURE,
      // format zig-zag: tanda tangan ganjil di kolom kiri, genap di kolom kanan
      NO_GANJIL: (i + 1) % 2 === 1 ? String(i + 1) : "",
      NO_GENAP: (i + 1) % 2 === 0 ? String(i + 1) : "",
      TTD_GANJIL: (i + 1) % 2 === 1 && att ? att.signature || BLANK_SIGNATURE : BLANK_SIGNATURE,
      TTD_GENAP: (i + 1) % 2 === 0 && att ? att.signature || BLANK_SIGNATURE : BLANK_SIGNATURE,
    };
  });

  const stringCustom = Object.fromEntries(
    Object.entries(custom).map(([k, v]) => [k.toUpperCase(), String(v ?? "")]),
  );

  const serverValues = {
    NAMA_SEKOLAH: school?.name ?? "",
    ALAMAT_SEKOLAH: school?.address ?? "",
    TELEPON_SEKOLAH: school?.phone ?? "",
    NPSN: school?.npsn ?? "",
    JUDUL_UJIAN: exam.title,
    MAPEL: exam.subject.name,
    JENIS_UJIAN: exam.examType.name,
    TAHUN_AJARAN: exam.academicYear.year,
    SEMESTER: exam.academicYear.semester,
    KELAS: exam.classes.map((c) => c.name).join(", "),
    RUANG: unique(students.map((s) => s.room)).join(", "),
    SESI: unique(students.map((s) => s.session)).join(", "),
    HARI: fmt(exam.startTime, { weekday: "long" }),
    TANGGAL: fmt(exam.startTime, { day: "2-digit", month: "2-digit", year: "numeric" }),
    TANGGAL_LENGKAP: fmt(exam.startTime, { day: "numeric", month: "long", year: "numeric" }),
    TGL: fmt(exam.startTime, { day: "numeric" }),
    BULAN: fmt(exam.startTime, { month: "long" }),
    TAHUN: fmt(exam.startTime, { year: "numeric" }),
    WAKTU_MULAI: fmt(exam.startTime, { hour: "2-digit", minute: "2-digit" }),
    WAKTU_SELESAI: fmt(exam.endTime, { hour: "2-digit", minute: "2-digit" }),
    DURASI: String(exam.duration),
    PENGAWAS: resolveSupervisorName(exam.supervisor?.name, custom[REPLACEMENT_KEY]),
    PENGAWAS_UTAMA: exam.supervisor?.name ?? "",
    TTD_PENGAWAS: isValidSignature(custom[SIGNATURE_KEY]) ? custom[SIGNATURE_KEY] : BLANK_SIGNATURE,
    JUMLAH_PESERTA: String(students.length),
    JUMLAH_HADIR: String(hadir.length),
    JUMLAH_TIDAK_HADIR: String(absen.length),
    NAMA_TIDAK_HADIR: absen.map((s) => s.name).join(", ") || "-",
    [STUDENT_LOOP_NAME]: rows,
  };

  // Isian pengawas boleh menimpa penanda otomatis yang diizinkan (data lapangan
  // bisa beda dari sistem). Penanda terkunci (tanda tangan, nama pengawas) tetap dari server.
  const overrides = applyOverrides ? overridesOf(stringCustom) : {};
  return { ...stringCustom, ...serverValues, ...overrides };
}

const overridesOf = (custom: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    SERVER_FIELDS.filter((f) => !LOCKED_AUTO.has(f.name) && f.name in custom).map((f) => [
      f.name,
      custom[f.name],
    ]),
  );

export async function loadAttendanceRows(examId: string): Promise<AttendanceRow[]> {
  const loaded = await loadExamRoster(examId);
  if (!loaded) return [];
  return loaded.students.map((s) => ({
    studentId: s.id,
    name: s.name,
    nisn: s.nisn,
    className: s.class.name,
    signedAt: loaded.byStudent.get(s.id)?.signedAt ?? null,
  }));
}
