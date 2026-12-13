import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act, cleanup } from "@testing-library/react";
import type { MonitoringLiveData } from "@/lib/monitoring-snapshot";

const mockRefresh = vi.fn();
const mockRouter = { refresh: mockRefresh };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));
vi.mock("@/actions/monitoring", () => ({
  resetSesiSiswa: vi.fn(),
  bebaskanLoginSiswa: vi.fn(),
  tambahWaktuUjian: vi.fn(),
  kirimPengumumanUjian: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import MonitoringLive from "@/components/layout/monitoring/detail/MonitoringLive";

const row = (studentId: string, name: string, patch: Record<string, unknown> = {}) => ({
  studentId,
  name,
  nisn: studentId,
  startTime: "08.00.00",
  status: "ONGOING" as const,
  violationCount: 0,
  lastLog: "",
  hasMultiLogin: false,
  isOngoing: true,
  isOffline: false,
  silentSec: 3,
  ...patch,
});

const live = (patch: Partial<MonitoringLiveData> = {}): MonitoringLiveData => ({
  stats: { belumMulai: 0, sedangMengerjakan: 1, sudahSubmit: 0, bermasalah: 0, terputus: 0 },
  rows: [row("s1", "Ani")],
  finished: false,
  generatedAt: 1000,
  ...patch,
});

const jsonResponse = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

const fetchMock = vi.fn();

const tick = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

describe("MonitoringLive", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("menampilkan data awal dari server beserta konten yang disisipkan", () => {
    const { getByText } = render(
      <MonitoringLive examId="e1" initial={live()}>
        <p>Form pengumuman</p>
      </MonitoringLive>,
    );
    expect(getByText("Ani")).toBeTruthy();
    expect(getByText("Form pengumuman")).toBeTruthy();
    expect(getByText("Mengerjakan")).toBeTruthy();
  });

  test("polling memanggil endpoint jadwal itu dan memperbarui tabel", async () => {
    fetchMock.mockImplementation(() =>
      jsonResponse(
        live({
          rows: [row("s1", "Ani"), row("s2", "Budi", { status: null, isOngoing: false, startTime: null })],
          stats: { belumMulai: 1, sedangMengerjakan: 1, sudahSubmit: 0, bermasalah: 0, terputus: 0 },
          generatedAt: 2000,
        }),
      ),
    );
    const { getByText, queryByText } = render(<MonitoringLive examId="e1" initial={live()} />);
    expect(queryByText("Budi")).toBeNull();

    await tick(10_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/guru/monitoring/e1");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: "no-store" });
    expect(getByText("Budi")).toBeTruthy();
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("sesi habis (401): minta router menyegarkan supaya diarahkan ke login, data lama tetap", async () => {
    fetchMock.mockImplementation(() => jsonResponse({ error: "x" }, 401));
    const { getByText } = render(<MonitoringLive examId="e1" initial={live()} />);
    await tick(10_000);
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(getByText("Ani")).toBeTruthy();
  });

  test("server error atau jaringan putus: data lama tetap tampil dan polling lanjut", async () => {
    fetchMock.mockImplementationOnce(() => jsonResponse({}, 500));
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    fetchMock.mockImplementation(() => jsonResponse(live({ rows: [row("s1", "Ani Baru")], generatedAt: 5000 })));
    const { getByText, queryByText } = render(<MonitoringLive examId="e1" initial={live()} />);

    await tick(10_000);
    await tick(10_000);
    expect(getByText("Ani")).toBeTruthy();
    expect(queryByText("Ani Baru")).toBeNull();

    await tick(10_000); // pulih
    expect(getByText("Ani Baru")).toBeTruthy();
  });

  test("data server yang lebih baru (setelah aksi pengawas) menggantikan hasil polling lama, dan sebaliknya", async () => {
    fetchMock.mockImplementation(() => jsonResponse(live({ rows: [row("s1", "Hasil Polling")], generatedAt: 3000 })));
    const { getByText, queryByText, rerender } = render(<MonitoringLive examId="e1" initial={live()} />);
    await tick(10_000);
    expect(getByText("Hasil Polling")).toBeTruthy();

    // aksi (mis. reset sesi) me-revalidate halaman: server mengirim data lebih baru
    rerender(<MonitoringLive examId="e1" initial={live({ rows: [row("s1", "Setelah Aksi")], generatedAt: 4000 })} />);
    expect(getByText("Setelah Aksi")).toBeTruthy();
    expect(queryByText("Hasil Polling")).toBeNull();

    // data server yang lebih lama tidak boleh menimpa polling yang lebih baru
    rerender(<MonitoringLive examId="e1" initial={live({ rows: [row("s1", "Usang")], generatedAt: 500 })} />);
    expect(queryByText("Usang")).toBeNull();
  });

  test("ujian selesai: polling berhenti setelah data terakhir", async () => {
    fetchMock.mockImplementation(() => jsonResponse(live({ finished: true, generatedAt: 2000 })));
    const { getByText } = render(<MonitoringLive examId="e1" initial={live()} />);
    await tick(10_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await tick(60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getByText("Ujian selesai, pembaruan otomatis berhenti")).toBeTruthy();
  });

  test("id jadwal di URL di-encode", async () => {
    fetchMock.mockImplementation(() => jsonResponse(live({ generatedAt: 2000 })));
    render(<MonitoringLive examId="a/b c" initial={live()} />);
    await tick(10_000);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/guru/monitoring/a%2Fb%20c");
  });
});
