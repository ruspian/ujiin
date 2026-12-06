import { Question } from "@prisma/client";

export type StudentAnswerValue = string | string[] | Record<string, string>;

export type AnswerDetail = {
  value: StudentAnswerValue;
  score: number;
  isGraded: boolean;
}

export type AttemptAnswersJSON = Record<string, AnswerDetail>;

export type UpdateCorrectionParams = {
  attemptId: string;
  examId: string;
  updatedAnswers: AttemptAnswersJSON;
}

export type CorrectionFormProps = {
  attemptId: string;
  examId: string;
  studentName: string;
  questions: Question[];
  initialAnswers: AttemptAnswersJSON;
}

export type Params = {
  params: {
    examId: string;
    attemptId: string;
  };
}
