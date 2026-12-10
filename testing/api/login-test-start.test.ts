import { beforeEach, describe, expect, it, vi } from "vitest";

const { verifikasi, getId } = vi.hoisted(() => ({
  verifikasi: vi.fn(),
  getId: vi.fn(),
}));
vi.mock("@/actions/ujian", () => ({ verifikasiTokenUjian: verifikasi }));
vi.mock("@/lib/getStudentAuth", () => ({ getStudentIdFromSession: getId }));

import { POST } from "@/app/api/login-test/start/route";

const req = (body: unknown) =>
  new Request("http://x/api/login-test/start", {
    method: "POST",
    body: JSON.stringify(body),
  });

describe("POST /api/login-test/start", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ENABLE_LOGIN_TEST = "true";
  });

  it("404 saat ENABLE_LOGIN_TEST tidak aktif", async () => {
    delete process.env.ENABLE_LOGIN_TEST;
    const res = await POST(req({ examId: "e1" }));
    expect(res.status).toBe(404);
    expect(verifikasi).not.toHaveBeenCalled();
  });

  it("400 tanpa examId", async () => {
    const res = await POST(req({}));
    expect(res.status).toBe(400);
  });

  it("401 bila belum login", async () => {
    getId.mockResolvedValue(null);
    const res = await POST(req({ examId: "e1", token: "ABC" }));
    expect(res.status).toBe(401);
    expect(verifikasi).not.toHaveBeenCalled();
  });

  it("meneruskan ke verifikasiTokenUjian dengan identitas dari sesi", async () => {
    getId.mockResolvedValue("s1");
    verifikasi.mockResolvedValue({ success: true, message: "ok", attemptId: "a1" });
    const res = await POST(req({ examId: "e1", token: "ABC" }));
    expect(await res.json()).toEqual({ success: true, message: "ok", attemptId: "a1" });
    expect(verifikasi).toHaveBeenCalledWith("e1", "s1", "ABC");
  });
});
