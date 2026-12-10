"use server";

import { canTakeExam } from "@/lib/exam-participants";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { requireRole, ACCESS_DENIED } from "@/lib/require-role";
import { getStudentAuth } from "@/lib/getStudentAuth";
import { DocTemplateType, type Prisma } from "@prisma/client";
import {
  MAX_TEMPLATE_BYTES,
  describeTemplateError,
  inspectTemplate,
  looksLikeDocx,
  renderTemplate,
  type TemplateTag,
} from "@/lib/doc-template";
import { mergeDocx } from "@/lib/doc-merge";
import {
  REPLACEMENT_KEY,
  SIGNATURE_KEY,
  customFieldsOf,
  editableAutoFieldsOf,
} from "@/lib/doc-fields";
import { buildExamDocData, loadAttendanceRows } from "@/lib/doc-data";
import { mergeFormFields, missingRequired, normalizeFieldValue } from "@/lib/doc-field-defs";
import {
  generateAttendanceCode,
  isValidSignature,
  makeAttendanceQrPayload,
  parseAttendanceInput,
} from "@/lib/attendance-code";
import {
  LOGIN_WINDOW_MS,
  isRateLimited,
  recordFailure,
  resetRateLimit,
} from "@/lib/rate-limit";

async function loadDefinedFields() {
  const rows = await prisma.docField.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    kind: r.kind,
    options: Array.isArray(r.options) ? (r.options as string[]) : [],
    required: r.required,
  }));
}

const TYPES = new Set<string>(Object.values(DocTemplateType));
const MAX_CUSTOM_VALUE = 5000;
const ABSEN_MAX_FAILURES = 10;

// ---------------------------------------------------------------- admin: template

export async function uploadDocTemplate(formData: FormData) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }

  const type = String(formData.get("type") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 100);
  const file = formData.get("file");

  if (!TYPES.has(type)) return { success: false, message: "Jenis template tidak valid." };
  if (!name) return { success: false, message: "Nama template wajib diisi." };
  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "Pilih file template (.docx)." };
  }
  if (!file.name.toLowerCase().endsWith(".docx")) {
    return { success: false, message: "Format file harus .docx (Word)." };
  }
  if (file.size > MAX_TEMPLATE_BYTES) {
    return { success: false, message: "Ukuran template maksimal 3 MB." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!looksLikeDocx(buffer)) {
    return { success: false, message: "File bukan dokumen Word (.docx) yang valid." };
  }

  let tags: TemplateTag[];
  try {
    tags = inspectTemplate(buffer);
  } catch (error) {
    return { success: false, message: describeTemplateError(error) };
  }
  if (tags.length === 0) {
    return {
      success: false,
      message: "Tidak ada penanda {{...}} di template. Tulis misalnya {{NAMA}} atau {{MAPEL}}.",
    };
  }

  try {
    const hasActive = await prisma.docTemplate.count({
      where: { type: type as DocTemplateType, active: true },
    });
    await prisma.docTemplate.create({
      data: {
        type: type as DocTemplateType,
        name,
        fileName: file.name.slice(0, 150),
        data: buffer,
        tags: tags as unknown as Prisma.InputJsonValue,
        active: hasActive === 0,
      },
    });
    revalidatePath("/admin/berita-acara");
    return { success: true, message: "Template tersimpan." };
  } catch (error) {
    console.error("UPLOAD_DOC_TEMPLATE_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

export async function setActiveDocTemplate(id: string) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  try {
    const target = await prisma.docTemplate.findUnique({
      where: { id },
      select: { type: true },
    });
    if (!target) return { success: false, message: "Template tidak ditemukan." };

    await prisma.$transaction([
      prisma.docTemplate.updateMany({
        where: { type: target.type },
        data: { active: false },
      }),
      prisma.docTemplate.update({ where: { id }, data: { active: true } }),
    ]);
    revalidatePath("/admin/berita-acara");
    return { success: true, message: "Template dipakai." };
  } catch (error) {
    console.error("SET_ACTIVE_TEMPLATE_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

export async function deleteDocTemplate(id: string) {
  if (!(await requireRole("ADMIN"))) {
    return { success: false, message: ACCESS_DENIED };
  }
  try {
    await prisma.docTemplate.delete({ where: { id } });
    revalidatePath("/admin/berita-acara");
    return { success: true, message: "Template dihapus." };
  } catch (error) {
    console.error("DELETE_TEMPLATE_ERROR:", error);
    return { success: false, message: "Template tidak ditemukan." };
  }
}

// ------------------------------------------------------------- pengawas / admin

/** Pengawas, pembuat jadwal, atau admin boleh mengelola absen & berita acara jadwal ini. */
async function authorizeExamManager(examId: string) {
  const session = await auth();
  const user = session?.user;
  if (!user?.id || (user.role !== "ADMIN" && user.role !== "GURU")) return null;
  if (!examId) return null;
  if (user.role === "GURU") {
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      select: { supervisorId: true, authorId: true },
    });
    if (!exam || (exam.supervisorId !== user.id && exam.authorId !== user.id)) {
      return null;
    }
  }
  return user;
}

async function ensureAttendanceCode(examId: string): Promise<string> {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: { attendanceCode: true },
  });
  if (exam?.attendanceCode) return exam.attendanceCode;

  for (let i = 0; i < 5; i++) {
    const code = generateAttendanceCode();
    try {
      await prisma.exam.update({ where: { id: examId }, data: { attendanceCode: code } });
      return code;
    } catch {
      // bentrok kode unik: coba kode lain
    }
  }
  throw new Error("Gagal membuat kode absen");
}

export async function getAttendanceState(examId: string) {
  if (!(await authorizeExamManager(examId))) {
    return { success: false as const, message: ACCESS_DENIED };
  }
  try {
    const code = await ensureAttendanceCode(examId);
    const rows = await loadAttendanceRows(examId);
    return {
      success: true as const,
      code,
      qr: makeAttendanceQrPayload(code),
      total: rows.length,
      hadir: rows.filter((r) => r.signedAt).length,
      rows: rows.map((r) => ({
        studentId: r.studentId,
        name: r.name,
        nisn: r.nisn,
        className: r.className,
        signedAt: r.signedAt ? r.signedAt.toISOString() : null,
      })),
    };
  } catch (error) {
    console.error("GET_ATTENDANCE_STATE_ERROR:", error);
    return { success: false as const, message: "Terjadi kesalahan server!" };
  }
}

/**
 * Pengawas mencatat kehadiran siswa secara manual (HP mati, salah tanda tangan,
 * terlambat absen). Tanpa gambar tanda tangan: di dokumen kolomnya kosong dan
 * bisa ditandatangani manual setelah dicetak.
 */
export async function tandaiHadirManual(examId: string, studentId: string) {
  if (!(await authorizeExamManager(examId))) return { success: false, message: ACCESS_DENIED };
  try {
    const roster = await loadAttendanceRows(examId);
    if (!roster.some((r) => r.studentId === studentId)) {
      return { success: false, message: "Siswa bukan peserta ujian ini." };
    }
    await prisma.attendance.upsert({
      where: { examId_studentId: { examId, studentId } },
      create: { examId, studentId, signature: "" },
      update: {},
    });
    revalidatePath(`/guru/monitoring/${examId}`);
    return { success: true, message: "Siswa dicatat hadir." };
  } catch (error) {
    console.error("TANDAI_HADIR_MANUAL_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

/** Pengawas menghapus catatan absen siswa (salah orang / salah tanda tangan) agar bisa absen ulang. */
export async function hapusAbsenSiswa(examId: string, studentId: string) {
  if (!(await authorizeExamManager(examId))) return { success: false, message: ACCESS_DENIED };
  try {
    const { count } = await prisma.attendance.deleteMany({ where: { examId, studentId } });
    if (count === 0) return { success: false, message: "Siswa belum tercatat hadir." };
    revalidatePath(`/guru/monitoring/${examId}`);
    return { success: true, message: "Catatan absen dihapus. Siswa bisa absen ulang." };
  } catch (error) {
    console.error("HAPUS_ABSEN_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

export async function rotateAttendanceCode(examId: string) {
  if (!(await authorizeExamManager(examId))) {
    return { success: false, message: ACCESS_DENIED };
  }
  try {
    await prisma.exam.update({ where: { id: examId }, data: { attendanceCode: null } });
    await ensureAttendanceCode(examId);
    return { success: true, message: "Kode absen diganti." };
  } catch (error) {
    console.error("ROTATE_ATTENDANCE_CODE_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

export async function getBeritaAcaraForm(examId: string) {
  if (!(await authorizeExamManager(examId))) {
    return { success: false as const, message: ACCESS_DENIED };
  }
  const [template, saved, activeTemplates, definedFields] = await Promise.all([
    prisma.docTemplate.findFirst({
      where: { type: "BERITA_ACARA", active: true },
      select: { id: true, name: true, tags: true },
    }),
    prisma.beritaAcara.findUnique({ where: { examId }, select: { data: true } }),
    prisma.docTemplate.findMany({ where: { active: true }, select: { tags: true } }),
    loadDefinedFields(),
  ]);
  const tags = template ? (template.tags as unknown as TemplateTag[]) : [];
  const detected = activeTemplates.flatMap((t) =>
    customFieldsOf(t.tags as unknown as TemplateTag[]).map((f) => f.name),
  );
  const fields = mergeFormFields(definedFields, detected);
  const autoDefs = editableAutoFieldsOf(tags);
  // nilai otomatis dari sistem (tanpa isian pengawas) sebagai isian awal & pembanding
  const autoData = autoDefs.length
    ? await buildExamDocData(examId, { applyOverrides: false, signatures: false })
    : null;
  const autoFields = autoDefs.map((f) => ({
    name: f.name,
    label: f.label,
    auto: String(autoData?.[f.name] ?? ""),
  }));
  const values =
    saved?.data && typeof saved.data === "object"
      ? (saved.data as Record<string, string>)
      : {};
  const absensi = await prisma.docTemplate.count({
    where: { type: "ABSENSI", active: true },
  });
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
    select: { supervisor: { select: { name: true } } },
  });
  return {
    success: true as const,
    supervisorName: exam?.supervisor?.name ?? "",
    hasBeritaAcaraTemplate: !!template,
    hasAbsensiTemplate: absensi > 0,
    templateName: template?.name ?? null,
    fields,
    autoFields,
    values,
  };
}

export async function saveBeritaAcaraData(
  examId: string,
  values: Record<string, string>,
) {
  const user = await authorizeExamManager(examId);
  if (!user) return { success: false, message: ACCESS_DENIED };

  try {
    const [template, activeTemplates, definedFields] = await Promise.all([
      prisma.docTemplate.findFirst({
        where: { type: "BERITA_ACARA", active: true },
        select: { tags: true },
      }),
      prisma.docTemplate.findMany({ where: { active: true }, select: { tags: true } }),
      loadDefinedFields(),
    ]);
    const tags = template ? (template.tags as unknown as TemplateTag[]) : [];
    const fieldDefs = new Map(
      mergeFormFields(
        definedFields,
        activeTemplates.flatMap((t) =>
          customFieldsOf(t.tags as unknown as TemplateTag[]).map((f) => f.name),
        ),
      ).map((f) => [f.name, f]),
    );
    const autoNames = editableAutoFieldsOf(tags).map((f) => f.name);
    // nama pengawas pengganti selalu boleh disimpan (dipakai juga di daftar hadir)
    const allowed = new Set<string>([
      REPLACEMENT_KEY,
      SIGNATURE_KEY,
      ...fieldDefs.keys(),
      ...autoNames,
    ]);
    const autoData = autoNames.length
      ? await buildExamDocData(examId, { applyOverrides: false, signatures: false })
      : null;

    const clean: Record<string, string> = {};
    for (const [key, raw] of Object.entries(values ?? {})) {
      const name = key.toUpperCase();
      if (!allowed.has(name)) continue; // hanya kolom yang ada di template
      const text = String(raw ?? "");
      if (name === SIGNATURE_KEY) {
        // tanda tangan pengawas: hanya PNG valid; string kosong eksplisit = dihapus
        if (isValidSignature(text)) clean[name] = text;
        continue;
      }
      const limit = name === REPLACEMENT_KEY ? 100 : MAX_CUSTOM_VALUE;
      const def = fieldDefs.get(name);
      const value = (def ? normalizeFieldValue(def, text) : text).slice(0, limit);
      // nilai otomatis yang tidak diubah tidak disimpan, supaya tetap mengikuti data sistem
      if (autoNames.includes(name) && value === String(autoData?.[name] ?? "")) continue;
      clean[name] = value;
    }

    // Tanda tangan yang sudah tersimpan tidak boleh hilang hanya karena form
    // dikirim tanpa kuncinya (mis. halaman belum selesai dimuat). Menghapus
    // harus eksplisit: kunci ada dengan nilai kosong.
    const submittedKeys = new Set(Object.keys(values ?? {}).map((k) => k.toUpperCase()));
    if (!(SIGNATURE_KEY in clean) && !submittedKeys.has(SIGNATURE_KEY)) {
      const previous = await prisma.beritaAcara.findUnique({
        where: { examId },
        select: { data: true },
      });
      const old = (previous?.data ?? {}) as Record<string, unknown>;
      if (typeof old[SIGNATURE_KEY] === "string" && isValidSignature(old[SIGNATURE_KEY] as string)) {
        clean[SIGNATURE_KEY] = old[SIGNATURE_KEY] as string;
      }
    }

    await prisma.beritaAcara.upsert({
      where: { examId },
      create: { examId, data: clean, filledBy: user.id },
      update: { data: clean, filledBy: user.id },
    });
    return { success: true, message: "Berita acara tersimpan." };
  } catch (error) {
    console.error("SAVE_BERITA_ACARA_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

const slugOf = (value: unknown) =>
  String(value ?? "ujian")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "ujian";

/**
 * Satu dokumen berisi berita acara lalu daftar hadir, diisi dengan data ujian.
 * Hasil: berkas .docx (base64) untuk diunduh sebagai Word atau diubah jadi PDF di browser.
 * Bila salah satu template belum aktif, yang tersedia saja yang dipakai.
 */
export async function buildExamDocument(examId: string) {
  if (!(await authorizeExamManager(examId))) {
    return { success: false as const, message: ACCESS_DENIED };
  }
  try {
    const templates = await prisma.docTemplate.findMany({
      where: { active: true },
      select: { type: true, data: true },
    });
    const ordered = (["BERITA_ACARA", "ABSENSI"] as const)
      .map((type) => templates.find((t) => t.type === type))
      .filter((t): t is NonNullable<typeof t> => !!t);
    if (ordered.length === 0) {
      return {
        success: false as const,
        message: "Admin belum mengaktifkan template berita acara atau daftar hadir.",
      };
    }
    const data = await buildExamDocData(examId);
    if (!data) return { success: false as const, message: "Jadwal tidak ditemukan." };

    const required = (await loadDefinedFields()).filter((f) => f.required);
    const missing = missingRequired(mergeFormFields(required, []), data);
    if (missing.length > 0) {
      return {
        success: false as const,
        message: `Lengkapi dulu kolom wajib: ${missing.join(", ")}.`,
      };
    }

    const rendered = ordered.map((t) => renderTemplate(Buffer.from(t.data), data));
    const merged = await mergeDocx(rendered);
    return {
      success: true as const,
      fileName: `berita-acara-dan-daftar-hadir-${slugOf(data.MAPEL)}`,
      base64: merged.toString("base64"),
    };
  } catch (error) {
    console.error("BUILD_EXAM_DOCUMENT_ERROR:", error);
    return {
      success: false as const,
      message: `Gagal membuat dokumen: ${describeTemplateError(error)}`,
    };
  }
}

// ----------------------------------------------------------------------- siswa

const ABSEN_FAIL = "Kode absen tidak valid. Periksa lagi kode/QR dari pengawas.";

async function findEligibleExam(code: string, studentId: string, classId: string) {
  const exam = await prisma.exam.findUnique({
    where: { attendanceCode: code },
    select: {
      id: true,
      title: true,
      status: true,
      startTime: true,
      endTime: true,
      subject: { select: { name: true } },
      classes: { select: { id: true } },
      participants: { select: { id: true } },
      attendances: { where: { studentId }, select: { signedAt: true } },
    },
  });
  if (!exam) return { error: ABSEN_FAIL };
  if (!exam.classes.some((c) => c.id === classId)) {
    return { error: "Jadwal ini bukan untuk kelas Anda." };
  }
  if (!canTakeExam(exam, { id: studentId, classId })) {
    return { error: "Anda tidak terdaftar sebagai peserta jadwal ini." };
  }
  const now = Date.now();
  if (
    exam.status !== "PUBLISHED" ||
    now < exam.startTime.getTime() ||
    now > exam.endTime.getTime()
  ) {
    return { error: "Absen untuk jadwal ini belum dibuka atau sudah ditutup." };
  }
  return { exam };
}

/** Langkah 1 siswa: periksa QR/kode, tampilkan jadwal yang akan diabsen. */
export async function cekKodeAbsen(input: string) {
  const student = await getStudentAuth();
  if (!student) return { success: false, message: "Sesi login berakhir." };

  const code = parseAttendanceInput(input);
  const limitKey = `absen:${student.id}`;
  if (await isRateLimited(limitKey, ABSEN_MAX_FAILURES)) {
    return { success: false, message: "Terlalu banyak percobaan. Tunggu 10 menit." };
  }
  if (!code) {
    await recordFailure(limitKey, LOGIN_WINDOW_MS);
    return { success: false, message: ABSEN_FAIL };
  }

  try {
    const found = await findEligibleExam(code, student.id, student.classId);
    if ("error" in found) {
      await recordFailure(limitKey, LOGIN_WINDOW_MS);
      return { success: false, message: found.error ?? ABSEN_FAIL };
    }
    const { exam } = found;
    return {
      success: true,
      code,
      title: exam.title,
      subject: exam.subject.name,
      alreadySigned: exam.attendances.length > 0,
    };
  } catch (error) {
    console.error("CEK_KODE_ABSEN_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

/** Langkah 2 siswa: kirim tanda tangan. Satu siswa satu kali per jadwal. */
export async function kirimAbsen(input: string, signature: string) {
  const student = await getStudentAuth();
  if (!student) return { success: false, message: "Sesi login berakhir." };

  const code = parseAttendanceInput(input);
  if (!code) return { success: false, message: ABSEN_FAIL };
  if (!isValidSignature(signature)) {
    return { success: false, message: "Tanda tangan belum diisi atau tidak valid." };
  }

  try {
    const found = await findEligibleExam(code, student.id, student.classId);
    if ("error" in found) return { success: false, message: found.error ?? ABSEN_FAIL };
    const { exam } = found;
    if (exam.attendances.length > 0) {
      return { success: false, message: "Anda sudah absen untuk ujian ini." };
    }

    await prisma.attendance.create({
      data: { examId: exam.id, studentId: student.id, signature },
    });
    await resetRateLimit(`absen:${student.id}`);
    return { success: true, message: "Absen berhasil. Tanda tangan Anda tercatat." };
  } catch (error) {
    // unique(examId, studentId): kirim ganda bersamaan
    if ((error as { code?: string })?.code === "P2002") {
      return { success: false, message: "Anda sudah absen untuk ujian ini." };
    }
    console.error("KIRIM_ABSEN_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}
