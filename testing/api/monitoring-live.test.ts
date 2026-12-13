import { describe, test, expect, vi, beforeEach } from "vitest";

const auth = vi.fn();
const loadMonitoringSnapshot = vi.fn();

vi.mock("@/lib/auth", () => ({ auth: () => auth() }));
vi.mock("@/lib/monitoring-snapshot", () => ({
  loadMonitoringSnapshot: (...args: unknown[]) => loadMonitoringSnapshot(...args),
}));

import { GET } from "@/app/api/guru/monitoring/[id]/route";

const call = (id = "exam1") => GET(new Request("http://x/api/guru/monitoring/" + id), { params: Promise.resolve({ id }) });

const live = {
  stats: { belumMulai: 1, sedangMengerjakan: 2, sudahSubmit: 0, bermasalah: 0, terputus: 0 },
  rows: [],
  finished: false,
  generatedAt: 123,
};

describe("GET /api/guru/monitoring/[id]", () => {
  beforeEach(() => vi.clearAllMocks());

  test("tanpa login: 401 dan data tidak pernah dimuat", async () => {
    auth.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(401);
    expect(loadMonitoringSnapshot).not.toHaveBeenCalled();
  });

  test.each(["SISWA", "ADMIN"])("peran %s ditolak 401", async (role) => {
    auth.mockResolvedValue({ user: { id: "u1", role } });
    const res = await call();
    expect(res.status).toBe(401);
    expect(loadMonitoringSnapshot).not.toHaveBeenCalled();
  });

  test("guru yang bukan pengawas jadwal: 404 (sama dengan jadwal tidak ada)", async () => {
    auth.mockResolvedValue({ user: { id: "guruLain", role: "GURU" } });
    loadMonitoringSnapshot.mockResolvedValue(null);
    const res = await call("exam1");
    expect(res.status).toBe(404);
    expect(loadMonitoringSnapshot).toHaveBeenCalledWith("exam1", "guruLain");
    expect(JSON.stringify(await res.json())).not.toContain("exam1");
  });

  test("pengawas: 200 berisi data live saja, tidak boleh di-cache", async () => {
    auth.mockResolvedValue({ user: { id: "guru1", role: "GURU" } });
    loadMonitoringSnapshot.mockResolvedValue({ meta: { examId: "exam1", title: "UTS" }, live });
    const res = await call("exam1");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual(live);
    expect(loadMonitoringSnapshot).toHaveBeenCalledWith("exam1", "guru1");
  });

  test("respons 401 dan 404 juga tidak boleh di-cache", async () => {
    auth.mockResolvedValue(null);
    expect((await call()).headers.get("Cache-Control")).toBe("no-store");
    auth.mockResolvedValue({ user: { id: "g", role: "GURU" } });
    loadMonitoringSnapshot.mockResolvedValue(null);
    expect((await call()).headers.get("Cache-Control")).toBe("no-store");
  });
});
