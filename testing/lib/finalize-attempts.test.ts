import { describe, test, expect, vi, beforeEach } from "vitest";

const findMany = vi.fn();
const updateMany = vi.fn();
const questionFindMany = vi.fn();

vi.mock("@/lib/prisma", () => ({
  prisma: {
    attempt: { findMany: (...a: unknown[]) => findMany(...a), updateMany: (...a: unknown[]) => updateMany(...a) },
    question: { findMany: (...a: unknown[]) => questionFindMany(...a) },
  },
}));

import { finalizeExpiredAttempts } from "@/lib/finalize-attempts";

const HOUR = 3_600_000;
const light = (id: string, endOffset: number) => ({
  id,
  examId: "e1",
  startTime: new Date(Date.now() - 2 * HOUR),
  extraSeconds: 0,
  exam: { endTime: new Date(Date.now() + endOffset), duration: 600 },
});

describe("finalizeExpiredAttempts", () => {
  beforeEach(() => vi.clearAllMocks());

  test("tidak ada yang kedaluwarsa: jawaban tidak pernah dimuat", async () => {
    findMany.mockResolvedValueOnce([light("a", HOUR)]);
    expect(await finalizeExpiredAttempts({ examIds: ["e1"] })).toBe(0);
    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany.mock.calls[0][0].select.answers).toBeUndefined();
  });

  test("hanya yang kedaluwarsa yang dimuat jawabannya lalu dikumpulkan", async () => {
    findMany
      .mockResolvedValueOnce([light("old", -HOUR), light("live", HOUR)])
      .mockResolvedValueOnce([{ id: "old", answers: { q1: "A" }, essayScores: null }]);
    questionFindMany.mockResolvedValueOnce([
      { id: "q1", type: "MULTIPLE_CHOICE", score: 10, correctAnswer: "A", exams: [{ id: "e1" }] },
    ]);
    updateMany.mockResolvedValue({ count: 1 });

    expect(await finalizeExpiredAttempts({ examIds: ["e1"] })).toBe(1);
    expect(findMany.mock.calls[1][0].where).toEqual({ id: { in: ["old"] } });
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(updateMany.mock.calls[0][0].where.id).toBe("old");
    expect(updateMany.mock.calls[0][0].data.score).toBe(100);
  });
});
