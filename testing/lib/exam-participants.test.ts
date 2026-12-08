import { describe, expect, it } from "vitest";
import {
  canTakeExam,
  onlyParticipants,
  participantWhere,
} from "@/lib/exam-participants";

const exam = (participants: string[]) => ({
  classes: [{ id: "k1" }],
  participants: participants.map((id) => ({ id })),
});

describe("canTakeExam", () => {
  it("jadwal biasa: semua siswa di kelas boleh", () => {
    expect(canTakeExam(exam([]), { id: "s1", classId: "k1" })).toBe(true);
  });
  it("menolak siswa di luar kelas", () => {
    expect(canTakeExam(exam([]), { id: "s1", classId: "k2" })).toBe(false);
  });
  it("susulan: hanya yang terdaftar", () => {
    expect(canTakeExam(exam(["s1"]), { id: "s1", classId: "k1" })).toBe(true);
    expect(canTakeExam(exam(["s1"]), { id: "s2", classId: "k1" })).toBe(false);
  });
});

describe("onlyParticipants", () => {
  const students = [{ id: "a" }, { id: "b" }];
  it("tanpa daftar khusus tidak menyaring", () => {
    expect(onlyParticipants(students, [])).toEqual(students);
  });
  it("menyaring ke daftar khusus", () => {
    expect(onlyParticipants(students, [{ id: "b" }])).toEqual([{ id: "b" }]);
  });
});

describe("participantWhere", () => {
  it("kosong bila tanpa daftar khusus", () => {
    expect(participantWhere([])).toEqual({});
  });
  it("membatasi id bila ada daftar khusus", () => {
    expect(participantWhere([{ id: "a" }])).toEqual({ id: { in: ["a"] } });
  });
});
