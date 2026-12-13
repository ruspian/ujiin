import { describe, expect, test } from "vitest";
import type { Attempt, Student } from "@prisma/client";
import {
  buildMonitoringRows,
  buildMonitoringStats,
  sortByAttention,
  summarizeViolationLogs,
  toRowView,
  isMonitoringFinished,
} from "@/lib/monitoring-rows";

const NOW = 1_000_000_000;
const student = (id: string, name: string) => ({ id, name, nisn: id }) as Student;
const attempt = (studentId: string, patch: Partial<Attempt>) =>
  ({ studentId, status: "ONGOING", violationCount: 0, lastSeenAt: new Date(NOW - 5_000), ...patch }) as Attempt;

const students = [student("a", "Ani"), student("b", "Budi"), student("c", "Cici"), student("d", "Dedi")];
const attempts = [
  attempt("a", {}),
  attempt("b", { lastSeenAt: new Date(NOW - 200_000) }),
  attempt("c", { status: "CHEATED", violationCount: 3 }),
];

describe("monitoring-rows", () => {
  const rows = buildMonitoringRows(students, attempts, NOW);

  test("terputus bila lewat 150 detik tanpa kabar", () => {
    expect(rows.find((r) => r.student.id === "a")).toMatchObject({ isOffline: false, silentSec: 5 });
    expect(rows.find((r) => r.student.id === "b")).toMatchObject({ isOffline: true, silentSec: 200 });
  });

  test("urutan: terputus, curang, lalu belum mulai", () => {
    expect(sortByAttention(rows).map((r) => r.student.id)).toEqual(["b", "c", "a", "d"]);
  });

  test("statistik", () => {
    expect(buildMonitoringStats(4, attempts, rows)).toEqual({
      belumMulai: 1,
      sedangMengerjakan: 2,
      sudahSubmit: 0,
      bermasalah: 1,
      terputus: 1,
    });
  });

  test("ringkasan log pelanggaran", () => {
    expect(summarizeViolationLogs([{ jenis: "pindah tab" }, { jenis: "login ganda" }])).toEqual({
      hasMultiLogin: true,
      lastLog: "login ganda",
    });
    expect(summarizeViolationLogs(null)).toEqual({ hasMultiLogin: false, lastLog: "" });
  });
});

describe("toRowView", () => {
  const built = buildMonitoringRows(
    students,
    [
      attempt("a", {
        violationLogs: [{ jenis: "login ganda: perangkat lain" }, { jenis: "pindah tab" }] as never,
        startTime: new Date(NOW - 60_000),
      }),
    ],
    NOW,
  );

  test("hanya membawa data tampilan, tanpa jawaban atau log mentah", () => {
    const view = toRowView(built[0]);
    expect(view).toMatchObject({
      studentId: "a",
      name: "Ani",
      status: "ONGOING",
      lastLog: "pindah tab",
      hasMultiLogin: true,
      isOngoing: true,
      isOffline: false,
    });
    expect(view.startTime).toMatch(/\d/);
    expect(view).not.toHaveProperty("answers");
    expect(view).not.toHaveProperty("violationLogs");
  });

  test("siswa yang belum mulai: status null dan jam kosong", () => {
    expect(toRowView(built[1])).toMatchObject({ status: null, startTime: null, violationCount: 0, lastLog: "" });
  });
});

describe("isMonitoringFinished", () => {
  const rowsOf = (attempts: ReturnType<typeof attempt>[]) => buildMonitoringRows(students, attempts, NOW);
  const FUTURE = NOW + 3_600_000;
  const PAST = NOW - 1000;

  test("masih ada yang mengerjakan: terus dipantau, walau waktu ujian lewat", () => {
    const rows = rowsOf([attempt("a", { status: "ONGOING" }), attempt("b", { status: "SUBMITTED" })]);
    expect(isMonitoringFinished(rows, PAST, NOW)).toBe(false);
  });

  test("tak ada yang mengerjakan dan waktu ujian lewat: selesai", () => {
    const rows = rowsOf([attempt("a", { status: "SUBMITTED" })]);
    expect(isMonitoringFinished(rows, PAST, NOW)).toBe(true);
  });

  test("jendela ujian masih terbuka dan ada siswa belum mulai: belum selesai", () => {
    const rows = rowsOf([attempt("a", { status: "SUBMITTED" })]);
    expect(isMonitoringFinished(rows, FUTURE, NOW)).toBe(false);
  });

  test("semua siswa sudah menyelesaikan walau jendela ujian masih terbuka: selesai", () => {
    const rows = rowsOf(students.map((s) => attempt(s.id, { status: "SUBMITTED" })));
    expect(isMonitoringFinished(rows, FUTURE, NOW)).toBe(true);
  });

  test("tanpa siswa sama sekali dan jendela terbuka: belum selesai", () => {
    expect(isMonitoringFinished([], FUTURE, NOW)).toBe(false);
  });
});
