import { AlertCircle } from "lucide-react";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import { isAnswered } from "@/lib/student-answers";
import ChoiceReview from "./ChoiceReview";
import EssayReview from "./EssayReview";
import MatchingReview from "./MatchingReview";
import TrueFalseReview from "./TrueFalseReview";
import type { ReviewProps, ReviewQuestion } from "./types";

const TYPE_LABEL: Partial<Record<ReviewQuestion["type"], string>> = {
  MULTIPLE_CHOICE: "PILIHAN GANDA",
  MULTIPLE_CHOICE_COMPLEX: "PILIHAN GANDA KOMPLEKS",
  MATCHING: "MENJODOHKAN",
  TRUE_FALSE: "BENAR / SALAH",
};

const AnswerReview = ({ question, answer }: ReviewProps) => {
  switch (question.type) {
    case "MULTIPLE_CHOICE":
    case "MULTIPLE_CHOICE_COMPLEX":
      return <ChoiceReview question={question} answer={answer} />;
    case "TRUE_FALSE":
      return <TrueFalseReview question={question} answer={answer} />;
    case "MATCHING":
      return <MatchingReview question={question} answer={answer} />;
    case "ESSAY":
      return <EssayReview question={question} answer={answer} />;
    default:
      return null;
  }
};

type QuestionReviewCardProps = ReviewProps & { number: number };

/** Satu soal beserta jawaban siswa dan kuncinya. */
export default function QuestionReviewCard({ question, answer, number }: QuestionReviewCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="bg-gray-900 text-white w-8 h-8 flex items-center justify-center rounded-xl font-bold text-sm">
            {number}
          </span>
          <span className="text-xs font-bold bg-blue-100 text-blue-700 px-3 py-1 rounded-lg">
            {TYPE_LABEL[question.type]}
          </span>
        </div>
        <span className="text-xs font-bold text-gray-500">Bobot: {question.score} Poin</span>
      </div>

      <div className="p-6 md:p-8">
        <div className="mb-6 text-gray-800">
          <RichTextReadOnly content={question.text} />
        </div>

        <div className="bg-gray-50/50 rounded-2xl border border-gray-200 p-5 space-y-4">
          <AnswerReview question={question} answer={answer} />

          {!isAnswered(answer) && question.type !== "ESSAY" && (
            <div className="mt-4 flex items-center gap-2 text-sm font-bold text-red-500 bg-red-50 p-3 rounded-xl border border-red-100">
              <AlertCircle size={16} /> Siswa tidak menjawab soal ini.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
