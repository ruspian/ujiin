// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const examCall = vi.fn();
vi.mock("@/lib/exam-api", () => ({
  examCall: (...args: unknown[]) => examCall(...args),
  UnauthorizedError: class UnauthorizedError extends Error {},
}));

import { useExamSync } from "@/hooks/useExamSync";
import { useExamStore } from "@/store/useExamStore";
import type { ExamTiming } from "@/lib/exam-timing";

const setup = (timing?: ExamTiming) =>
  renderHook(() =>
    useExamSync({
      timing,
      attemptId: "att1",
      enabled: true,
      onClosed: vi.fn(),
      onSubmitted: vi.fn(),
      onUnauthorized: vi.fn(),
      onViolation: vi.fn(),
    }),
  );

const saveCalls = () => examCall.mock.calls.filter(([p]) => p.type === "save");

describe("useExamSync: simpan jawaban", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    examCall.mockReset();
    examCall.mockResolvedValue({ success: true });
    useExamStore.getState().clearExam();
    useExamStore.getState().initExam("att1", {}, 0);
  });
  afterEach(() => vi.useRealTimers());

  it("ganti jawaban beruntun digabung jadi satu request setelah jeda", async () => {
    const { result } = setup();
    act(() => result.current.saveAnswers({ q1: "A" }));
    await act(() => vi.advanceTimersByTimeAsync(500));
    act(() => result.current.saveAnswers({ q1: "B" }));
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(saveCalls()).toHaveLength(0); // jeda dihitung ulang dari ketikan terakhir
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(saveCalls()).toHaveLength(1);
    expect(saveCalls()[0][0].answers).toEqual({ q1: "B" });
  });

  it("jawaban langsung tertulis di perangkat sebelum terkirim", () => {
    const { result } = setup();
    act(() => result.current.saveAnswers({ q1: "C" }));
    const s = useExamStore.getState();
    expect(s.answers).toEqual({ q1: "C" });
    expect(s.seq).toBeGreaterThan(s.syncedSeq);
    expect(window.localStorage.getItem("ujiin-backup-jawaban")).toContain('"C"');
  });

  it("tab disembunyikan: sisa jawaban dikirim langsung tanpa menunggu jeda", async () => {
    const { result } = setup();
    act(() => result.current.saveAnswers({ q1: "D" }));
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(saveCalls()).toHaveLength(1);
    expect(saveCalls()[0][0].answers).toEqual({ q1: "D" });
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });

  it("submit membawa semua jawaban walau jeda simpan belum lewat", async () => {
    const { result } = setup();
    act(() => result.current.saveAnswers({ q1: "E", q2: "F" }));
    await act(async () => result.current.requestSubmit());
    const submit = examCall.mock.calls.find(([p]) => p.type === "submit");
    expect(submit?.[0].answers).toEqual({ q1: "E", q2: "F" });
  });

  it("jawaban sisa dari sesi sebelumnya dikirim saat halaman dibuka lagi", async () => {
    useExamStore.getState().saveAnswers({ q1: "G" }); // tersimpan lokal, belum terkirim
    setup();
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(saveCalls()).toHaveLength(1);
    expect(saveCalls()[0][0].answers).toEqual({ q1: "G" });
  });

  it("jeda simpan mengikuti pengaturan timing dari server", async () => {
    const { result } = setup({
      heartbeatMs: 30_000,
      saveDebounceMs: 1_000,
      staleContactMs: 75_000,
      offlineAfterMs: 75_000,
    });
    act(() => result.current.saveAnswers({ q1: "H" }));
    await act(() => vi.advanceTimersByTimeAsync(900));
    expect(saveCalls()).toHaveLength(0);
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(saveCalls()).toHaveLength(1);
  });
});
