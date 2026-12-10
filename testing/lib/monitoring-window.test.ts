import { describe, test, expect } from "vitest";
import { MONITORING_LEAD_MINUTES, monitoringWindow } from "@/lib/monitoring-window";
import { MAX_EXTRA_MINUTES_TOTAL } from "@/lib/exam-config";

describe("monitoringWindow", () => {
  const now = new Date("2026-12-07T10:00:00Z");
  const where = monitoringWindow(now);

  test("jadwal tampil sedikit sebelum mulai (untuk token)", () => {
    expect(where.startTime).toEqual({
      lte: new Date(now.getTime() + MONITORING_LEAD_MINUTES * 60_000),
    });
  });

  test("jadwal berjalan (belum lewat jam selesai) tetap tampil", () => {
    expect(where.OR?.[0]).toEqual({ endTime: { gte: now } });
  });

  test("jadwal lewat jam selesai tetap tampil bila ada siswa ONGOING dengan tambahan waktu", () => {
    const extended = where.OR?.[1] as {
      endTime: { gte: Date };
      attempts: { some: Record<string, unknown> };
    };
    expect(extended.attempts.some).toEqual({
      status: "ONGOING",
      extraSeconds: { gt: 0 },
    });
    // batas atas = tambahan waktu maksimum, supaya tidak tampil selamanya
    expect(now.getTime() - extended.endTime.gte.getTime()).toBe(
      MAX_EXTRA_MINUTES_TOTAL * 60_000,
    );
  });
});
