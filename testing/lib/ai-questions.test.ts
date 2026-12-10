import { describe, expect, it, vi } from "vitest";
import {
  AiRequestError,
  aiRequestSchema,
  buildPrompt,
  callAi,
  getAiConfig,
  parseAiResponse,
} from "@/lib/ai-questions";

const pg = JSON.stringify({
  soal: [
    { teks: "Organ pemompa darah adalah...", opsi: ["A. Paru-paru", "Jantung", "Hati", "Ginjal"], kunci: "b" },
  ],
});

describe("parseAiResponse", () => {
  it("mengubah soal pilihan ganda menjadi baris import yang valid", () => {
    const { rows, skipped } = parseAiResponse(pg, { type: "MULTIPLE_CHOICE" }, 10);
    expect(skipped).toEqual([]);
    expect(rows[0]).toMatchObject({
      Tipe_Soal: "MULTIPLE_CHOICE",
      Opsi_A: "Paru-paru", // awalan "A." dibuang
      Opsi_B: "Jantung",
      Kunci_Jawaban: "B",
      Skor: 10,
    });
  });

  it("menerima JSON yang dibungkus code fence", () => {
    const { rows } = parseAiResponse("```json\n" + pg + "\n```", { type: "MULTIPLE_CHOICE" }, 10);
    expect(rows).toHaveLength(1);
  });

  it("membuang soal dengan kunci di luar pilihan", () => {
    const raw = JSON.stringify({
      soal: [
        { teks: "Soal rusak", opsi: ["a", "b"], kunci: "D" },
        { teks: "Soal baik", opsi: ["a", "b"], kunci: "A" },
      ],
    });
    const { rows, skipped } = parseAiResponse(raw, { type: "MULTIPLE_CHOICE" }, 10);
    expect(rows).toHaveLength(1);
    expect(skipped[0]).toContain("Soal 1");
  });

  it("melempar error bila semua soal tidak valid atau balasan bukan JSON", () => {
    expect(() => parseAiResponse(JSON.stringify({ soal: [{ teks: "x" }] }), { type: "MULTIPLE_CHOICE" }, 10)).toThrow();
    expect(() => parseAiResponse("maaf saya tidak bisa", { type: "ESSAY" }, 10)).toThrow();
  });

  it("meng-escape HTML dari AI", () => {
    const raw = JSON.stringify({ soal: [{ teks: "Apa itu <script>alert(1)</script>?", opsi: [], kunci: "" }] });
    const { rows } = parseAiResponse(raw, { type: "ESSAY" }, 10);
    expect(String(rows[0].Teks_Soal)).not.toContain("<script>");
  });

  it("benar/salah memakai kunci BENAR atau SALAH", () => {
    const raw = JSON.stringify({ soal: [{ teks: "Bumi itu datar", kunci: "salah" }] });
    expect(parseAiResponse(raw, { type: "TRUE_FALSE" }, 5).rows[0].Kunci_Jawaban).toBe("SALAH");
  });
});

describe("aiRequestSchema & buildPrompt", () => {
  const base = { subjectId: "m1", topic: "Fotosintesis", count: 5, type: "MULTIPLE_CHOICE", level: "sedang" };

  it("menolak jumlah di atas batas dan topik terlalu pendek", () => {
    expect(aiRequestSchema.safeParse({ ...base, count: 50 }).success).toBe(false);
    expect(aiRequestSchema.safeParse({ ...base, topic: "ab" }).success).toBe(false);
    expect(aiRequestSchema.safeParse(base).success).toBe(true);
  });

  it("prompt memuat mapel, topik, dan materi", () => {
    const req = aiRequestSchema.parse({ ...base, material: "Klorofil menyerap cahaya." });
    const { user } = buildPrompt(req, "Biologi");
    expect(user).toContain("Biologi");
    expect(user).toContain("Fotosintesis");
    expect(user).toContain("Klorofil menyerap cahaya.");
  });
});

describe("getAiConfig", () => {
  it("null bila API key kosong, default Gemini bila diisi", () => {
    expect(getAiConfig({} as NodeJS.ProcessEnv)).toBeNull();
    const cfg = getAiConfig({ AI_API_KEY: " k " } as unknown as NodeJS.ProcessEnv);
    expect(cfg?.apiKey).toBe("k");
    expect(cfg?.baseUrl).toContain("generativelanguage.googleapis.com");
  });
  it("mendukung penyedia lain lewat env", () => {
    const cfg = getAiConfig({
      AI_API_KEY: "k",
      AI_BASE_URL: "https://api.groq.com/openai/v1/",
      AI_MODEL: "llama",
    } as unknown as NodeJS.ProcessEnv);
    expect(cfg).toMatchObject({ baseUrl: "https://api.groq.com/openai/v1", model: "llama" });
  });
});

describe("callAi", () => {
  const cfg = { apiKey: "k", baseUrl: "https://x.test/v1", model: "m" };
  const prompt = { system: "s", user: "u" };
  const reply = (status: number, body: unknown) =>
    vi.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body }) as unknown as typeof fetch;

  it("mengembalikan isi balasan", async () => {
    const f = reply(200, { choices: [{ message: { content: "{}" } }] });
    await expect(callAi(cfg, prompt, f)).resolves.toBe("{}");
  });
  it("429 -> pesan batas gratis", async () => {
    await expect(callAi(cfg, prompt, reply(429, {}))).rejects.toThrow(/Batas pemakaian/);
  });
  it("401 -> API key tidak valid, tidak bisa diulang", async () => {
    const err = await callAi(cfg, prompt, reply(401, {})).catch((e) => e);
    expect(err).toBeInstanceOf(AiRequestError);
    expect(err.retryable).toBe(false);
  });
  it("503 sesaat -> diulang otomatis lalu berhasil", async () => {
    vi.useFakeTimers();
    const f = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "{}" } }] }) }) as unknown as typeof fetch;
    const p = callAi(cfg, prompt, f);
    await vi.advanceTimersByTimeAsync(2500);
    await expect(p).resolves.toBe("{}");
    expect(f).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
  it("503 terus -> pesan server sibuk", async () => {
    vi.useFakeTimers();
    const p = callAi(cfg, prompt, reply(503, {})).catch((e) => e);
    await vi.advanceTimersByTimeAsync(20000);
    expect((await p).message).toMatch(/sibuk/);
    vi.useRealTimers();
  });
  it("404 -> pesan memuat host, model, dan alasan penyedia", async () => {
    const err = await callAi(cfg, prompt, reply(404, { error: { message: "model not found" } })).catch((e) => e);
    expect(err.message).toContain("x.test");
    expect(err.message).toContain("model m");
    expect(err.message).toContain("model not found");
    expect(err.message).not.toContain("Bearer");
  });
  it("gagal jaringan -> pesan ramah, tanpa detail", async () => {
    const f = vi.fn().mockRejectedValue(new Error("ECONNREFUSED secret")) as unknown as typeof fetch;
    const err = await callAi(cfg, prompt, f).catch((e) => e);
    expect(err.message).not.toContain("secret");
  });
});
