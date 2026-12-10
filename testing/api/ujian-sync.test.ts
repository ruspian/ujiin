import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/getStudentAuth", () => ({
  getStudentIdFromSession: vi.fn(),
  isStudentSessionCurrent: vi.fn(),
}));
vi.mock("@/actions/ruang-ujian", () => ({
  autoSaveJawaban: vi.fn(async () => ({ success: true })),
  catatPelanggaran: vi.fn(async () => ({ success: true })),
  cekStatusAttempt: vi.fn(async () => ({ success: true })),
  heartbeatUjian: vi.fn(async () => ({ success: true })),
  submitUjianSiswa: vi.fn(async () => ({ success: true })),
}));

import { getStudentIdFromSession, isStudentSessionCurrent } from "@/lib/getStudentAuth";
import { autoSaveJawaban, catatPelanggaran } from "@/actions/ruang-ujian";
import { POST } from "@/app/api/ujian/sync/route";
import type { NextRequest } from "next/server";

const post = (body: unknown) =>
  POST(
    new Request("http://x/api/ujian/sync", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }) as unknown as NextRequest,
  );

describe("POST /api/ujian/sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getStudentIdFromSession).mockResolvedValue("s1");
    vi.mocked(isStudentSessionCurrent).mockResolvedValue(true);
  });

  it("401 untuk save/submit dari perangkat yang sudah digantikan", async () => {
    vi.mocked(isStudentSessionCurrent).mockResolvedValue(false);
    expect((await post({ type: "save", attemptId: "a", answers: {}, seq: 1 })).status).toBe(401);
    expect((await post({ type: "submit", attemptId: "a", answers: {} })).status).toBe(401);
    expect(autoSaveJawaban).not.toHaveBeenCalled();
  });

  it("401 tanpa sesi siswa", async () => {
    vi.mocked(getStudentIdFromSession).mockResolvedValue(null);
    expect((await post({ type: "status", attemptId: "a" })).status).toBe(401);
  });

  it("400 untuk JSON rusak, tanpa attemptId, atau jawaban bukan objek", async () => {
    expect((await post("{")).status).toBe(400);
    expect((await post({ type: "status" })).status).toBe(400);
    expect((await post({ type: "save", attemptId: "a", answers: "x" })).status).toBe(400);
  });

  it("400 'tidak dikenal' untuk type asing", async () => {
    const res = await post({ type: "hapus", attemptId: "a" });
    expect(res.status).toBe(400);
    expect((await res.json()).message).toBe("Permintaan tidak dikenal.");
  });

  it("meneruskan save dengan seq", async () => {
    const answers = { q1: "a", q2: ["a", "b"], q3: { x: "y" } };
    const res = await post({ type: "save", attemptId: "a", answers, seq: 3 });
    expect(res.status).toBe(200);
    expect(autoSaveJawaban).toHaveBeenCalledWith("a", answers, 3);
  });

  it("pelanggaran: sumber bawaan web, android dipertahankan", async () => {
    await post({ type: "violation", attemptId: "a", jenis: "blur" });
    expect(catatPelanggaran).toHaveBeenLastCalledWith("a", "blur", "web", undefined);
    await post({ type: "violation", attemptId: "a", jenis: "home", sumber: "android" });
    expect(catatPelanggaran).toHaveBeenLastCalledWith("a", "home", "android", undefined);
  });
});
