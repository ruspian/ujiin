"use client";

import { useEffect, useState } from "react";
import { isNativeApp } from "@/lib/native-app";
import { useExamStore } from "@/store/useExamStore";
import type { AnswersMap } from "@/types/ruang-ujian";

type Options = { attemptId: string; initialAnswers: AnswersMap; initialSeq: number };

/** Muat jawaban awal ke store (sekali) dan deteksi aplikasi Android; `isHydrated` = siap tampil. */
export const useExamHydration = ({ attemptId, initialAnswers, initialSeq }: Options) => {
  const initExam = useExamStore((s) => s.initExam);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isNative, setIsNative] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      initExam(attemptId, initialAnswers, initialSeq);
      setIsNative(isNativeApp());
      setIsHydrated(true);
    });
    // hanya saat pertama dimuat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isHydrated, isNative };
};
