import { Menu } from "lucide-react";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import { QUESTION_TYPE_LABEL } from "@/lib/exam-room";
import type { AnswersMap, ClientQuestion } from "@/types/ruang-ujian";
import ChoiceAnswer from "./ChoiceAnswer";
import EssayAnswer from "./EssayAnswer";
import MatchingAnswer from "./MatchingAnswer";
import TrueFalseAnswer from "./TrueFalseAnswer";

type QuestionViewProps = {
  question: ClientQuestion;
  /** Nomor tampil (mulai dari 1). */
  number: number;
  answers: AnswersMap;
  letterByPosition: boolean;
  activeLeftMatch: string | null;
  onActiveLeftMatchChange: (left: string | null) => void;
  onSelectChoice: (questionId: string, value: string, isComplex: boolean) => void;
  onMatch: (questionId: string, left: string, right: string) => void;
  onRemoveMatch: (questionId: string, left: string) => void;
  onTypeEssay: (questionId: string, text: string) => void;
  onEssayBlur: () => void;
  onOpenMobileNav: () => void;
};

const AnswerInput = (props: QuestionViewProps) => {
  const { question, answers } = props;
  switch (question.type) {
    case "MULTIPLE_CHOICE":
    case "MULTIPLE_CHOICE_COMPLEX":
      return (
        <ChoiceAnswer
          question={question}
          answers={answers}
          letterByPosition={props.letterByPosition}
          onSelect={props.onSelectChoice}
        />
      );
    case "MATCHING":
      return (
        <MatchingAnswer
          question={question}
          answers={answers}
          activeLeft={props.activeLeftMatch}
          onActiveLeftChange={props.onActiveLeftMatchChange}
          onMatch={props.onMatch}
          onRemoveMatch={props.onRemoveMatch}
        />
      );
    case "ESSAY":
      return (
        <EssayAnswer
          question={question}
          answers={answers}
          onType={props.onTypeEssay}
          onBlur={props.onEssayBlur}
        />
      );
    case "TRUE_FALSE":
      return <TrueFalseAnswer question={question} answers={answers} onSelect={props.onSelectChoice} />;
    default:
      return null;
  }
};

/** Satu soal: nomor, jenis, bobot, teks, dan input jawaban sesuai jenisnya. */
export default function QuestionView(props: QuestionViewProps) {
  const { question, number, onOpenMobileNav } = props;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6 sm:mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-3 py-1 bg-gray-900 text-white rounded-lg text-xs font-bold">
            No. {number}
          </div>
          <div className="px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-bold">
            {QUESTION_TYPE_LABEL[question.type]}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-gray-400 text-xs font-bold hidden sm:block">
            Bobot: <span className="text-blue-600">{question.score} Poin</span>
          </div>
          <button
            onClick={onOpenMobileNav}
            className="p-2 bg-gray-100 rounded-lg text-gray-600 hover:bg-gray-200 lg:hidden"
          >
            <Menu size={18} />
          </button>
        </div>
      </div>

      <div className="mb-8 sm:text-lg w-full max-w-full overflow-x-auto whitespace-pre-wrap wrap-break-words">
        <RichTextReadOnly key={question.id} content={question.text} />
      </div>

      <div className="space-y-3 mb-10 animate-in slide-in-from-bottom-4 duration-500">
        <AnswerInput {...props} />
      </div>
    </div>
  );
}
