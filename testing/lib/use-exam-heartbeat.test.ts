import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/lib/exam-config", () => ({ HEARTBEAT_INTERVAL_MS: 1000 }));
vi.mock("@/lib/exam-api", () => {
  class UnauthorizedError extends Error {}
  return { examCall: vi.fn(), UnauthorizedError };
});

import { examCall, UnauthorizedError } from "@/lib/exam-api";
import { useExamHeartbeat } from "@/hooks/useExamHeartbeat";

const handlers = () => ({
  onContact: vi.fn(),
  onClosed: vi.fn(),
  onUnauthorized: vi.fn(),
  onServerTime: vi.fn(),
  onExpire: vi.fn(),
  onAnnouncement: vi.fn(),
  onFlush: vi.fn(),
});

const tick = async () => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
};

describe("useExamHeartbeat", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(examCall).mockReset();
    sessionStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("selaraskan waktu, flush, dan tampilkan pengumuman baru satu kali", async () => {
    const h = handlers();
    vi.mocked(examCall).mockResolvedValue({
      success: true,
      status: "ONGOING",
      serverTime: "2026-01-01T00:00:00Z",
      remainingSeconds: 120,
      announcement: { text: "Tenang", at: "t1" },
    });
    renderHook(() => useExamHeartbeat("a1", h));
    await tick();
    await tick();
    expect(h.onContact).toHaveBeenCalledTimes(2);
    expect(h.onServerTime).toHaveBeenCalledWith("2026-01-01T00:00:00Z", 120);
    expect(h.onFlush).toHaveBeenCalledTimes(2);
    expect(h.onExpire).not.toHaveBeenCalled();
    expect(h.onAnnouncement).toHaveBeenCalledTimes(1);
  });

  it("waktu server habis memicu onExpire", async () => {
    const h = handlers();
    vi.mocked(examCall).mockResolvedValue({
      success: true,
      serverTime: "2026-01-01T00:00:00Z",
      remainingSeconds: 0,
    });
    renderHook(() => useExamHeartbeat("a1", h));
    await tick();
    expect(h.onExpire).toHaveBeenCalledTimes(1);
  });

  it("status CHEATED/SUBMITTED menutup sesi tanpa flush", async () => {
    const h = handlers();
    vi.mocked(examCall).mockResolvedValue({ success: true, status: "CHEATED" });
    renderHook(() => useExamHeartbeat("a1", h));
    await tick();
    expect(h.onClosed).toHaveBeenCalledWith("CHEATED");
    expect(h.onFlush).not.toHaveBeenCalled();
  });

  it("401 memanggil onUnauthorized; error jaringan diabaikan", async () => {
    const h = handlers();
    vi.mocked(examCall).mockRejectedValueOnce(new Error("offline"));
    vi.mocked(examCall).mockRejectedValueOnce(new UnauthorizedError());
    renderHook(() => useExamHeartbeat("a1", h));
    await tick();
    expect(h.onUnauthorized).not.toHaveBeenCalled();
    await tick();
    expect(h.onUnauthorized).toHaveBeenCalledTimes(1);
    expect(h.onContact).toHaveBeenCalledTimes(1);
  });
});
