import { describe, it, expect } from "vitest";
import { parseExamTiming, DEFAULT_EXAM_TIMING } from "@/lib/exam-timing";

describe("parseExamTiming", () => {
  it("tanpa env: bawaan 60 dtk, simpan 2 dtk, toleransi 150 dtk", () => {
    expect(parseExamTiming({})).toEqual({
      heartbeatMs: 60_000,
      saveDebounceMs: 2_000,
      staleContactMs: 150_000,
      offlineAfterMs: 150_000,
    });
    expect(DEFAULT_EXAM_TIMING).toEqual(parseExamTiming({}));
  });

  it("env valid dipakai, batas terputus ikut 2,5x heartbeat", () => {
    expect(parseExamTiming({ HEARTBEAT_MS: "30000", SAVE_DEBOUNCE_MS: "1000" })).toEqual({
      heartbeatMs: 30_000,
      saveDebounceMs: 1_000,
      staleContactMs: 75_000,
      offlineAfterMs: 75_000,
    });
  });

  it.each(["", "  ", "abc", "30s", "-5", "1.5", "NaN", "5000", "120000", "999999999"])(
    "HEARTBEAT_MS %j tidak valid/di luar 10-90 dtk: pakai bawaan",
    (raw) => {
      expect(parseExamTiming({ HEARTBEAT_MS: raw }).heartbeatMs).toBe(60_000);
    },
  );

  it.each(["", "abc", "50", "60000", "-1"])(
    "SAVE_DEBOUNCE_MS %j tidak valid/di luar 0,2-10 dtk: pakai bawaan",
    (raw) => {
      expect(parseExamTiming({ SAVE_DEBOUNCE_MS: raw }).saveDebounceMs).toBe(2_000);
    },
  );

  it("batas bawah dan atas diterima", () => {
    expect(parseExamTiming({ HEARTBEAT_MS: "10000" }).heartbeatMs).toBe(10_000);
    expect(parseExamTiming({ HEARTBEAT_MS: "90000" }).heartbeatMs).toBe(90_000);
    expect(parseExamTiming({ SAVE_DEBOUNCE_MS: "200" }).saveDebounceMs).toBe(200);
    expect(parseExamTiming({ SAVE_DEBOUNCE_MS: "10000" }).saveDebounceMs).toBe(10_000);
  });
});
