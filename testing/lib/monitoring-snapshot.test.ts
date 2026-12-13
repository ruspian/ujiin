import { describe, test, expect, vi, beforeEach } from "vitest";

const findUnique = vi.fn();
const finalize = vi.fn();

vi.mock("@/lib/prisma", () => ({ prisma: { exam: { findUnique: (...a: unknown[]) => findUnique(...a) } } }));
vi.mock("@/lib/finalize-attempts", () => ({ finalizeExpiredAttempts: (...a: unknown[]) => finalize(...a) }));

import { loadMonitoringSnapshot } from "@/lib/monitoring-snapshot";

const NOW = new Date("2026-12-13T03:00:00Z").getTime();
const exam = (patch: Record<string, unknown> = {}) => ({
  id: "e1",
  title: "UTS Matematika",
  endTime: new Date(NOW + 3_600_000),
  subject: { name: "Matematika" },
  attempts: [
    {
      studentId: "s1",
      status: "ONGOING",
      startTime: new Date(NOW - 600_000),
      lastSeenAt: new Date(NOW - 5_000),
      violationCount: 2,
      violationLogs: [{ jenis: "pindah tab" }],
    },
    {
      studentId: "s2",
      status: "SUBMITTED",
      startTime: new Date(NOW - 900_000),
      lastSeenAt: new Date(NOW - 400_000),
      violationCount: 0,
      violationLogs: null,
    },
  ],
  participants: [],
  classes: [
    {
      name: "10 TKJ",
      students: [
        { id: "s2", name: "Budi", nisn: "2" },
        { id: "s1", name: "Ani", nisn: "1" },
        { id: "s3", name: "Cici", nisn: "3" },
      ],
    },
  ],
  ...patch,
});

describe("loadMonitoringSnapshot", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    finalize.mockResolvedValue(0);
  });

  test("hanya mencari jadwal milik pengawas yang meminta", async () => {
    findUnique.mockResolvedValue(null);
    expect(await loadMonitoringSnapshot("e1", "guruA")).toBeNull();
    expect(findUnique.mock.calls[0][0].where).toEqual({ id: "e1", supervisorId: "guruA" });
  });

  test("pengerjaan kedaluwarsa dikumpulkan lebih dulu dan jawaban tidak ikut ditarik", async () => {
    findUnique.mockResolvedValue(exam());
    await loadMonitoringSnapshot("e1", "guruA");
    expect(finalize).toHaveBeenCalledWith({ examIds: ["e1"] });
    const select = findUnique.mock.calls[0][0].select;
    expect(select.attempts.select.answers).toBeUndefined();
    expect(select.attempts.select.essayScores).toBeUndefined();
  });

  test("meta, ringkasan, dan baris siap tampil (yang bermasalah di atas)", async () => {
    findUnique.mockResolvedValue(exam());
    const result = await loadMonitoringSnapshot("e1", "guruA");
    expect(result?.meta).toEqual({ examId: "e1", title: "UTS Matematika", subjectName: "Matematika", classNames: ["10 TKJ"] });
    expect(result?.live.stats).toMatchObject({ belumMulai: 1, sedangMengerjakan: 1, sudahSubmit: 1 });
    expect(result?.live.rows).toHaveLength(3);
    expect(result?.live.rows[0].studentId).toBe("s1"); // melanggar dan masih mengerjakan: perlu perhatian
    expect(result?.live.generatedAt).toBe(NOW);
    // tidak ada data mentah di payload
    expect(JSON.stringify(result?.live)).not.toContain("violationLogs");
  });

  test("daftar peserta khusus menyaring siswa", async () => {
    findUnique.mockResolvedValue(exam({ participants: [{ id: "s1" }] }));
    const result = await loadMonitoringSnapshot("e1", "guruA");
    expect(result?.live.rows.map((r) => r.studentId)).toEqual(["s1"]);
  });

  test("masih ada yang mengerjakan: belum selesai; semua selesai dan waktu lewat: selesai", async () => {
    findUnique.mockResolvedValue(exam());
    expect((await loadMonitoringSnapshot("e1", "g"))?.live.finished).toBe(false);

    findUnique.mockResolvedValue(
      exam({
        endTime: new Date(NOW - 1000),
        attempts: [
          { studentId: "s1", status: "SUBMITTED", startTime: new Date(NOW - 9e5), lastSeenAt: new Date(NOW - 5e5), violationCount: 0, violationLogs: null },
        ],
        classes: [{ name: "10 TKJ", students: [{ id: "s1", name: "Ani", nisn: "1" }] }],
      }),
    );
    expect((await loadMonitoringSnapshot("e1", "g"))?.live.finished).toBe(true);
  });
});
