import type { Question } from "@prisma/client";
import type { AnswerValue } from "@/lib/student-answers";

export type ReviewQuestion = Pick<Question, "id" | "type" | "score" | "text" | "options" | "correctAnswer">;

export type ReviewProps = {
  question: ReviewQuestion;
  answer: AnswerValue | undefined;
};
