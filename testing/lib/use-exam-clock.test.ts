import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useExamClock } from "@/hooks/useExamClock";

describe("useExamClock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("menghitung sisa waktu dari deadline dan memanggil onExpire sekali saat habis", () => {
    const onExpire = vi.fn();
    const { result } = renderHook(() =>
      useExamClock({
        endTime: "2026-01-01T00:00:05Z",
        serverTime: "2026-01-01T00:00:00Z",
        onExpire,
      }),
    );
    expect(result.current.timeLeft).toBe(5);
    act(() => void vi.advanceTimersByTime(3000));
    expect(result.current.timeLeft).toBe(2);
    expect(onExpire).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(3000));
    expect(result.current.timeLeft).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("syncWithServer menggeser deadline", () => {
    const { result } = renderHook(() =>
      useExamClock({
        endTime: "2026-01-01T00:00:05Z",
        serverTime: "2026-01-01T00:00:00Z",
        onExpire: () => {},
      }),
    );
    act(() => result.current.syncWithServer("2026-01-01T00:00:00Z", 60));
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current.timeLeft).toBe(59);
  });

  it("memakai onExpire terbaru, bukan yang pertama", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ cb }) =>
        useExamClock({
          endTime: "2026-01-01T00:00:02Z",
          serverTime: "2026-01-01T00:00:00Z",
          onExpire: cb,
        }),
      { initialProps: { cb: first } },
    );
    rerender({ cb: second });
    act(() => void vi.advanceTimersByTime(3000));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
