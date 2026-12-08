"use client";

import type { useExamSync } from "@/hooks/useExamSync";
import { toggleComplexChoice, withAnswer, withMatch, withoutMatch } from "@/lib/exam-room";
import type { AnswersMap } from "@/types/ruang-ujian";

type Sync = ReturnType<typeof useExamSync>;

const ESSAY_SAVE_DELAY_MS = 1500;

/** Aksi menjawab: setiap perubahan ditulis ke HP lalu dikirim lewat mesin sinkronisasi. */
export const useExamAnswers = (answers: AnswersMap, sync: Sync) => ({
  selectChoice: (questionId: string, value: string, isComplex = false) => {
    const next = isComplex ? toggleComplexChoice(answers[questionId], value) : value;
    sync.saveAnswers(withAnswer(answers, questionId, next));
  },
  selectMatch: (questionId: string, left: string, right: string) =>
    sync.saveAnswers(withMatch(answers, questionId, left, right)),
  removeMatch: (questionId: string, left: string) =>
    sync.saveAnswers(withoutMatch(answers, questionId, left)),
  /** Esai: tunda kirim 1,5 detik setelah berhenti mengetik. */
  typeEssay: (questionId: string, text: string) =>
    sync.saveAnswers(withAnswer(answers, questionId, text), ESSAY_SAVE_DELAY_MS),
  flush: () => {
    void sync.flush();
  },
});
