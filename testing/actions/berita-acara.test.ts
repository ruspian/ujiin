import { describe, test, expect, vi, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getStudentAuth } from "@/lib/getStudentAuth";
import { isRateLimited } from "@/lib/rate-limit";
import {
  cekKodeAbsen,
  deleteDocTemplate,
  getAttendanceState,
  kirimAbsen,
  saveBeritaAcaraData,
  hapusAbsenSiswa,
  tandaiHadirManual,
  uploadDocTemplate,
} from "@/actions/berita-acara";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    exam: { findUnique: vi.fn(), update: vi.fn() },
    attendance: { create: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
    docTemplate: {
      delete: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    docField: { findMany: vi.fn() },
    beritaAcara: { upsert: vi.fn(), findUnique: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/getStudentAuth", () => ({ getStudentAuth: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({
  LOGIN_WINDOW_MS: 1,
  isRateLimited: vi.fn(),
  recordFailure: vi.fn(),
  resetRateLimit: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const signature = "data:image/png;base64,iVBORw0KGgo" + "A".repeat(2000);
const soon = new Date(Date.now() - 10 * 60_000); // jadwal sudah mulai
const later = new Date(Date.now() + 90 * 60_000);

const examRow = (over: Record<string, unknown> = {}) => ({
  id: "e1",
  title: "PKn",
  status: "PUBLISHED",
  startTime: soon,
  endTime: later,
  subject: { name: "PKn" },
  classes: [{ id: "c1" }],
  participants: [],
  attendances: [],
  ...over,
});

describe("hak akses admin", () => {
  beforeEach(() => vi.clearAllMocks());

  test("non-admin tidak bisa unggah/hapus template", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "g1", role: "GURU" } } as never);
    expect((await uploadDocTemplate(new FormData())).success).toBe(false);
    expect((await deleteDocTemplate("t1")).success).toBe(false);
    expect(prisma.docTemplate.delete).not.toHaveBeenCalled();
  });

  test("unggah menolak bukan .docx", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
    const form = new FormData();
    form.set("type", "ABSENSI");
    form.set("name", "x");
    form.set("file", new File(["isi"], "x.pdf"));
    const res = await uploadDocTemplate(form);
    expect(res.success).toBe(false);
    expect(prisma.docTemplate.create).not.toHaveBeenCalled();
  });

  test("guru yang bukan pengawas tidak bisa membuka data absen", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "g2", role: "GURU" } } as never);
    vi.mocked(prisma.exam.findUnique).mockResolvedValue({ supervisorId: "g1", authorId: "g1" } as never);
    expect((await getAttendanceState("e1")).success).toBe(false);
  });
});

describe("tanda tangan pengawas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
    vi.mocked(prisma.docTemplate.findFirst).mockResolvedValue({ tags: [] } as never);
    vi.mocked(prisma.docTemplate.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.docField.findMany).mockResolvedValue([] as never);
  });

  test("PNG valid disimpan, bukan PNG dibuang", async () => {
    await saveBeritaAcaraData("e1", { TTD_PENGAWAS: signature });
    expect(vi.mocked(prisma.beritaAcara.upsert).mock.calls[0][0].create.data).toEqual({
      TTD_PENGAWAS: signature,
    });

    vi.mocked(prisma.beritaAcara.upsert).mockClear();
    await saveBeritaAcaraData("e1", { TTD_PENGAWAS: "data:text/html;base64,xxxx" });
    expect(vi.mocked(prisma.beritaAcara.upsert).mock.calls[0][0].create.data).toEqual({});
  });
});

describe("tanda tangan tidak hilang tanpa sengaja", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth).mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
    vi.mocked(prisma.docTemplate.findFirst).mockResolvedValue({ tags: [] } as never);
    vi.mocked(prisma.docTemplate.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.docField.findMany).mockResolvedValue([] as never);
    vi.mocked(prisma.beritaAcara.findUnique).mockResolvedValue({
      data: { TTD_PENGAWAS: signature },
    } as never);
  });

  test("form tanpa kunci tanda tangan mempertahankan yang lama", async () => {
    await saveBeritaAcaraData("e1", {});
    expect(vi.mocked(prisma.beritaAcara.upsert).mock.calls[0][0].update.data).toEqual({
      TTD_PENGAWAS: signature,
    });
  });

  test("kunci kosong eksplisit menghapus tanda tangan", async () => {
    await saveBeritaAcaraData("e1", { TTD_PENGAWAS: "" });
    expect(vi.mocked(prisma.beritaAcara.upsert).mock.calls[0][0].update.data).toEqual({});
  });
});

describe("absen siswa", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isRateLimited).mockResolvedValue(false);
    vi.mocked(getStudentAuth).mockResolvedValue({ id: "s1", classId: "c1" } as never);
  });

  test("kode valid + kelas sesuai -> info jadwal", async () => {
    vi.mocked(prisma.exam.findUnique).mockResolvedValue(examRow() as never);
    const res = await cekKodeAbsen("abcd23");
    expect(res.success).toBe(true);
    expect(res.title).toBe("PKn");
  });

  test("kelas lain ditolak", async () => {
    vi.mocked(prisma.exam.findUnique).mockResolvedValue(examRow({ classes: [{ id: "c9" }] }) as never);
    expect((await cekKodeAbsen("ABCD23")).success).toBe(false);
  });

  test("sebelum jadwal mulai atau sesudah selesai ditolak", async () => {
    vi.mocked(prisma.exam.findUnique).mockResolvedValue(
      examRow({ startTime: new Date(Date.now() + 5 * 60_000), endTime: new Date(Date.now() + 60 * 60_000) }) as never,
    );
    expect((await cekKodeAbsen("ABCD23")).success).toBe(false);

    vi.mocked(prisma.exam.findUnique).mockResolvedValue(
      examRow({ startTime: new Date(Date.now() - 120 * 60_000), endTime: new Date(Date.now() - 5 * 60_000) }) as never,
    );
    expect((await cekKodeAbsen("ABCD23")).success).toBe(false);
  });

  test("tanda tangan kosong/tidak valid ditolak sebelum ke database", async () => {
    const res = await kirimAbsen("ABCD23", "data:image/png;base64,AAAA");
    expect(res.success).toBe(false);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  test("kirim sukses menyimpan satu kali; kirim ulang ditolak", async () => {
    vi.mocked(prisma.exam.findUnique).mockResolvedValue(examRow() as never);
    vi.mocked(prisma.attendance.create).mockResolvedValue({} as never);
    expect((await kirimAbsen("ABCD23", signature)).success).toBe(true);
    expect(prisma.attendance.create).toHaveBeenCalledWith({
      data: { examId: "e1", studentId: "s1", signature },
    });

    vi.mocked(prisma.exam.findUnique).mockResolvedValue(
      examRow({ attendances: [{ signedAt: new Date() }] }) as never,
    );
    expect((await kirimAbsen("ABCD23", signature)).success).toBe(false);
  });

  test("balapan unique (P2002) dianggap sudah absen", async () => {
    vi.mocked(prisma.exam.findUnique).mockResolvedValue(examRow() as never);
    vi.mocked(prisma.attendance.create).mockRejectedValue({ code: "P2002" });
    const res = await kirimAbsen("ABCD23", signature);
    expect(res.success).toBe(false);
    expect(res.message).toContain("sudah absen");
  });

  test("rate limit aktif -> ditolak", async () => {
    vi.mocked(isRateLimited).mockResolvedValue(true);
    expect((await cekKodeAbsen("ABCD23")).success).toBe(false);
  });
});

describe("absen manual oleh pengawas", () => {
  beforeEach(() => vi.clearAllMocks());

  test("guru asing ditolak", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "g9", role: "GURU" } } as never);
    vi.mocked(prisma.exam.findUnique).mockResolvedValue({ supervisorId: "g1", authorId: "a1" } as never);
    expect((await tandaiHadirManual("e1", "s1")).success).toBe(false);
    expect((await hapusAbsenSiswa("e1", "s1")).success).toBe(false);
    expect(prisma.attendance.upsert).not.toHaveBeenCalled();
    expect(prisma.attendance.deleteMany).not.toHaveBeenCalled();
  });

  test("admin menghapus absen siswa", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
    vi.mocked(prisma.attendance.deleteMany).mockResolvedValue({ count: 1 } as never);
    const res = await hapusAbsenSiswa("e1", "s1");
    expect(res.success).toBe(true);
    expect(prisma.attendance.deleteMany).toHaveBeenCalledWith({ where: { examId: "e1", studentId: "s1" } });
  });

  test("hapus absen siswa yang belum hadir dilaporkan", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
    vi.mocked(prisma.attendance.deleteMany).mockResolvedValue({ count: 0 } as never);
    expect((await hapusAbsenSiswa("e1", "s1")).success).toBe(false);
  });
});
