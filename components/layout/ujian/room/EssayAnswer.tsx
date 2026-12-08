import type { AnswersMap, ClientQuestion } from "@/types/ruang-ujian";

type EssayAnswerProps = {
  question: ClientQuestion;
  answers: AnswersMap;
  onType: (questionId: string, text: string) => void;
  onBlur: () => void;
};

/** Esai: tempel dan seret teks diblokir. */
export default function EssayAnswer({ question, answers, onType, onBlur }: EssayAnswerProps) {
  return (
    <textarea
      className="w-full p-4 sm:p-6 bg-gray-50 border-2 border-gray-100 rounded-2xl sm:rounded-2xl text-sm focus:bg-white focus:border-blue-500 transition-all outline-none min-h-37.5 sm:min-h-50"
      placeholder="Ketik jawaban Anda..."
      onPaste={(e) => e.preventDefault()}
      onDrop={(e) => e.preventDefault()}
      spellCheck={false}
      autoComplete="off"
      autoCorrect="off"
      onBlur={onBlur}
      onChange={(e) => onType(question.id, e.target.value)}
      value={(answers[question.id] as string) || ""}
    />
  );
}
