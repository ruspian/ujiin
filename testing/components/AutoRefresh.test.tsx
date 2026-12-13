import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, act } from "@testing-library/react";
import AutoRefresh from "@/components/layout/shared/AutoRefresh"; // Sesuaikan path komponen lu, bos

// 1. MOCKING DEPENDENSI NEXT.JS ROUTER

const mockRefresh = vi.fn();

// router yang sama tiap render, seperti useRouter asli (referensinya stabil)
const mockRouter = { refresh: mockRefresh };

vi.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
}));

describe("Pengujian Komponen Logika - AutoRefresh (Fake Timers Mode)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Nyalakan mesin waktu Vitest sebelum tiap tes dimulai
    vi.useFakeTimers();
  });

  afterEach(() => {
    // Kembalikan waktu ke normal setelah tes selesai agar tidak merusak tes lain
    vi.useRealTimers();
  });

  // SKENARIO 1: INTERVAL DEFAULT (5000ms)

  test("Harus mengeksekusi router.refresh secara berkala sesuai interval default (5 detik)", () => {
    render(<AutoRefresh />);

    // Di awal render (detik ke-0), refresh belum boleh terpanggil
    expect(mockRefresh).not.toHaveBeenCalled();

    // Percepat waktu tepat 5000ms
    vi.advanceTimersByTime(5000);
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    // Percepat waktu 5000ms lagi (total 10 detik)
    vi.advanceTimersByTime(5000);
    expect(mockRefresh).toHaveBeenCalledTimes(2);
  });

  // SKENARIO 2: INTERVAL KUSTOM

  test("Harus mengeksekusi router.refresh sesuai prop interval yang dikustomisasi", () => {
    // Kita set interval jadi 2 detik (2000ms)
    render(<AutoRefresh interval={2000} />);

    // Majukan 1999ms, harusnya belum terpanggil
    vi.advanceTimersByTime(1999);
    expect(mockRefresh).not.toHaveBeenCalled();

    // Tambah 1ms lagi (genap 2000ms)
    vi.advanceTimersByTime(1);
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    // Tambah 4000ms (genap 6000ms total, harusnya terpanggil 3x)
    vi.advanceTimersByTime(4000);
    expect(mockRefresh).toHaveBeenCalledTimes(3);
  });

  // SKENARIO 3: PENCEGAHAN MEMORY LEAK (UNMOUNT)

  test("Harus menghapus interval (clearInterval) ketika komponen di-unmount dari DOM", () => {
    const { unmount } = render(<AutoRefresh interval={3000} />);

    // Majukan 3000ms pertama untuk memastikan interval berjalan normal
    vi.advanceTimersByTime(3000);
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    // Cabut paksa komponen dari DOM
    unmount();

    // Majukan waktu 3000ms lagi. Karena sudah di-unmount, fungsi harusnya tidak jalan lagi!
    vi.advanceTimersByTime(3000);
    expect(mockRefresh).toHaveBeenCalledTimes(1); // Tetap 1x, tidak bertambah jadi 2
  });
});

describe("AutoRefresh - HP pengawas bangun kembali", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  test("Segarkan seketika saat tab kembali terlihat atau jaringan pulih", () => {
    render(<AutoRefresh />);
    expect(mockRefresh).not.toHaveBeenCalled();

    document.dispatchEvent(new Event("visibilitychange"));
    expect(mockRefresh).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event("online"));
    expect(mockRefresh).toHaveBeenCalledTimes(2);
  });

  test("Tombol Segarkan memanggil refresh", () => {
    const { getByRole } = render(<AutoRefresh />);
    fireEvent.click(getByRole("button", { name: /Segarkan/ }));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});

describe("AutoRefresh - hemat CPU server", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  test("berhenti menyegarkan setelah tidak ada aktivitas melewati batas idle", () => {
    const { getByText } = render(<AutoRefresh interval={1000} idleAfter={5000} />);

    act(() => vi.advanceTimersByTime(5000));
    const sebelumIdle = mockRefresh.mock.calls.length;
    expect(sebelumIdle).toBeGreaterThan(0);

    act(() => vi.advanceTimersByTime(3000)); // lewat batas idle: dijeda
    const setelahJeda = mockRefresh.mock.calls.length;
    act(() => vi.advanceTimersByTime(20_000));
    expect(mockRefresh.mock.calls.length).toBe(setelahJeda);
    expect(getByText("Pembaruan dijeda karena tidak ada aktivitas")).toBeTruthy();
  });

  test("aktivitas pengawas melanjutkan pembaruan dan langsung menyegarkan", () => {
    const { queryByText } = render(<AutoRefresh interval={1000} idleAfter={5000} />);
    act(() => vi.advanceTimersByTime(8000));
    expect(queryByText("Pembaruan dijeda karena tidak ada aktivitas")).toBeTruthy();

    const jedaCount = mockRefresh.mock.calls.length;
    act(() => { fireEvent.pointerDown(window); });
    expect(mockRefresh.mock.calls.length).toBe(jedaCount + 1);
    expect(queryByText("Pembaruan dijeda karena tidak ada aktivitas")).toBeNull();

    act(() => vi.advanceTimersByTime(1000));
    expect(mockRefresh.mock.calls.length).toBe(jedaCount + 2);
  });

  test("aktivitas yang terus ada mencegah jeda", () => {
    render(<AutoRefresh interval={1000} idleAfter={5000} />);
    for (let i = 0; i < 10; i++) {
      act(() => vi.advanceTimersByTime(1000));
      act(() => { fireEvent.pointerDown(window); });
    }
    expect(mockRefresh).toHaveBeenCalledTimes(10);
  });

  test("active=false: tidak ada penyegaran otomatis, tombol Segarkan tetap bisa", () => {
    const { getByText, getByRole } = render(<AutoRefresh interval={1000} active={false} />);
    act(() => vi.advanceTimersByTime(30_000));
    window.dispatchEvent(new Event("online"));
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(getByText("Ujian selesai, pembaruan otomatis berhenti")).toBeTruthy();

    fireEvent.click(getByRole("button", { name: /Segarkan/ }));
    expect(mockRefresh).toHaveBeenCalledTimes(1);
  });
});

describe("AutoRefresh - mode onRefresh (ambil data ringan, tanpa render ulang server)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  test("memakai onRefresh dan tidak memanggil router.refresh", async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    render(<AutoRefresh interval={1000} onRefresh={onRefresh} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(3);
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  test("permintaan yang masih berjalan tidak ditumpuk", async () => {
    let finish: () => void = () => {};
    const onRefresh = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<AutoRefresh interval={1000} onRefresh={onRefresh} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);

    await act(async () => {
      finish();
      await vi.advanceTimersByTimeAsync(1000);
    });
    expect(onRefresh).toHaveBeenCalledTimes(2);
  });

  test("gagal terus: tidak crash, polling lanjut, lalu muncul penanda data belum terbaru", async () => {
    const onRefresh = vi.fn().mockRejectedValue(new Error("offline"));
    const { getByText } = render(<AutoRefresh interval={5000} onRefresh={onRefresh} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(onRefresh.mock.calls.length).toBeGreaterThan(3);
    expect(getByText("Data mungkin belum terbaru")).toBeTruthy();
  });

  test("berhasil: label menampilkan jam pembaruan, bukan peringatan", async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const { queryByText } = render(<AutoRefresh interval={5000} onRefresh={onRefresh} />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(queryByText("Data mungkin belum terbaru")).toBeNull();
  });

  test("tombol Segarkan memakai onRefresh", async () => {
    const onRefresh = vi.fn().mockResolvedValue(undefined);
    const { getByRole } = render(<AutoRefresh interval={60_000} onRefresh={onRefresh} />);
    await act(async () => {
      fireEvent.click(getByRole("button", { name: /Segarkan/ }));
    });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});
