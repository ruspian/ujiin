import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { isRateLimited } from "@/lib/rate-limit";
import { generateAiQuestions } from "@/actions/ai-questions";

vi.mock("@/lib/prisma", () => ({ prisma: { subjectAssignment: { findFirst: vi.fn() } } }));
vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ isRateLimited: vi.fn(), recordFailure: vi.fn() }));

const input = { subjectId: "m1", topic: "Fotosintesis", count: 2, type: "ESSAY", level: "sedang" };
const okFetch = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ soal: [{ teks: "Jelaskan fotosintesis" }] }) } }],
      }),
    }),
  );

describe("generateAiQuestions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv("AI_API_KEY", "kunci");
    vi.mocked(auth).mockResolvedValue({ user: { id: "g1", role: "GURU" } } as never);
    vi.mocked(prisma.subjectAssignment.findFirst).mockResolvedValue({ subject: { name: "Biologi" } } as never);
    vi.mocked(isRateLimited).mockResolvedValue(false);
  });

  it("hanya guru", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "a1", role: "ADMIN" } } as never);
    expect((await generateAiQuestions(input)).success).toBe(false);
  });

  it("ditolak bila fitur belum diaktifkan (API key kosong)", async () => {
    vi.stubEnv("AI_API_KEY", "");
    const res = await generateAiQuestions(input);
    expect(res).toMatchObject({ success: false });
  });

  it("ditolak untuk mapel yang tidak diampu", async () => {
    vi.mocked(prisma.subjectAssignment.findFirst).mockResolvedValue(null);
    expect((await generateAiQuestions(input)).success).toBe(false);
  });

  it("ditolak saat batas per jam tercapai, tanpa memanggil AI", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    vi.mocked(isRateLimited).mockResolvedValue(true);
    expect((await generateAiQuestions(input)).success).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("isian tidak valid ditolak", async () => {
    expect((await generateAiQuestions({ ...input, count: 99 })).success).toBe(false);
  });

  it("berhasil menghasilkan draf", async () => {
    okFetch();
    const res = await generateAiQuestions(input);
    expect(res).toMatchObject({ success: true });
    if (res.success) expect(res.rows).toHaveLength(1);
  });
});
