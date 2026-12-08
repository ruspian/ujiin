"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createQuestion, updateQuestion } from "@/actions/question";
import {
  buildQuestionDraft,
  DEFAULT_SCORE,
  initialCorrectMultiple,
  initialCorrectSingle,
  initialEssayAnswer,
  initialMatchingPairs,
  initialOptionTexts,
  initialTrueFalse,
  newMatchingPair,
  totalMatchingScore,
  type MatchingPair,
  type OptionId,
} from "@/lib/question-form";
import type { ExtendedFormSoalProps, QuestionType } from "@/types/question";

const MIN_MATCHING_PAIRS = 2;

/** State dan aksi form buat/ubah soal untuk semua jenis soal. */
export const useQuestionForm = ({
  subjectId,
  classId,
  typeId,
  questionId,
  initialData,
}: ExtendedFormSoalProps) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const [questionType, setQuestionType] = useState<QuestionType>(
    initialData?.type || "MULTIPLE_CHOICE",
  );
  const [text, setText] = useState(initialData?.text || "");
  const [score, setScore] = useState<number>(initialData?.score || DEFAULT_SCORE);
  const [options, setOptions] = useState(() => initialOptionTexts(initialData));
  const [correctSingle, setCorrectSingle] = useState(() => initialCorrectSingle(initialData));
  const [correctMultiple, setCorrectMultiple] = useState(() => initialCorrectMultiple(initialData));
  const [essayAnswer, setEssayAnswer] = useState(() => initialEssayAnswer(initialData));
  const [trueFalse, setTrueFalse] = useState(() => initialTrueFalse(initialData));
  const [matchingPairs, setMatchingPairs] = useState(() => initialMatchingPairs(initialData));

  const setOptionText = (id: OptionId, html: string) =>
    setOptions((prev) => ({ ...prev, [id]: html }));

  const toggleCorrectMultiple = (id: string) =>
    setCorrectMultiple((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  const addMatchingPair = () => setMatchingPairs((prev) => [...prev, newMatchingPair()]);

  const removeMatchingPair = (index: number) =>
    setMatchingPairs((prev) => prev.filter((_, i) => i !== index));

  const updateMatchingPair = (index: number, patch: Partial<MatchingPair>) =>
    setMatchingPairs((prev) => prev.map((pair, i) => (i === index ? { ...pair, ...patch } : pair)));

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    const draft = buildQuestionDraft({
      type: questionType,
      text,
      score,
      options,
      correctSingle,
      correctMultiple,
      essayAnswer,
      trueFalse,
      matchingPairs,
    });
    if (!draft.ok) {
      toast.error(draft.message);
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        subjectId,
        classIds: classId ? classId.split(",") : [],
        typeId,
        type: questionType,
        score: draft.score,
        text,
        options: draft.options,
        correctAnswer: draft.correctAnswer,
      };
      const result = questionId
        ? await updateQuestion(questionId, payload)
        : await createQuestion(payload);

      if (!result.success) {
        toast.error(result.message);
        setIsLoading(false);
        return;
      }
      toast.success(result.message);
      router.push(`/guru/soal/${subjectId}?classId=${classId}&type=${typeId}`);
    } catch (error) {
      console.error("Submit Error:", error);
      toast.error("Terjadi kesalahan jaringan saat menyimpan soal.");
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    isEditing: Boolean(questionId),
    cancel: () => router.back(),
    submit,
    questionType,
    setQuestionType,
    text,
    setText,
    score,
    setScore,
    options,
    setOptionText,
    correctSingle,
    setCorrectSingle,
    correctMultiple,
    toggleCorrectMultiple,
    essayAnswer,
    setEssayAnswer,
    trueFalse,
    setTrueFalse,
    matchingPairs,
    matchingTotal: totalMatchingScore(matchingPairs),
    canRemoveMatchingPair: matchingPairs.length > MIN_MATCHING_PAIRS,
    addMatchingPair,
    removeMatchingPair,
    updateMatchingPair,
  };
};
