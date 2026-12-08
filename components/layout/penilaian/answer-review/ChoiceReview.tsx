import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import type { OptionMC } from "@/lib/student-answers";
import type { ReviewProps } from "./types";

type Mark = { borderClass: string; badge: { label: string; className: string } | null };

const markFor = (isStudentChoice: boolean, isCorrectKey: boolean): Mark => {
  if (isStudentChoice && isCorrectKey) {
    return {
      borderClass: "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500",
      badge: { label: "Pilihan Siswa (Benar)", className: "bg-emerald-500 text-white" },
    };
  }
  if (isStudentChoice) {
    return {
      borderClass: "border-red-400 bg-red-50",
      badge: { label: "Pilihan Siswa (Salah)", className: "bg-red-500 text-white" },
    };
  }
  if (isCorrectKey) {
    return {
      borderClass: "border-blue-400 bg-blue-50/50 ring-1 ring-blue-400 border-dashed",
      badge: { label: "Kunci Jawaban", className: "bg-blue-100 text-blue-700" },
    };
  }
  return { borderClass: "border-gray-200 bg-white", badge: null };
};

/** Pilihan ganda (biasa & kompleks): pilihan siswa vs kunci. */
export default function ChoiceReview({ question, answer }: ReviewProps) {
  const complex = question.type === "MULTIPLE_CHOICE_COMPLEX";
  const options = question.options as unknown as OptionMC[];

  return (
    <div className="space-y-3">
      {options.map((opt) => {
        const isStudentChoice = complex
          ? Array.isArray(answer) && answer.includes(opt.id)
          : answer === opt.id;
        const isCorrectKey = complex
          ? question.correctAnswer.split(",").includes(opt.id)
          : question.correctAnswer === opt.id;
        const { borderClass, badge } = markFor(isStudentChoice, isCorrectKey);

        return (
          <div
            key={opt.id}
            className={`flex items-start gap-4 p-4 rounded-xl border ${borderClass}`}
          >
            <div
              className={`w-8 h-8 shrink-0 flex items-center justify-center font-bold text-sm rounded-lg border-2 ${isStudentChoice ? "bg-gray-900 border-gray-900 text-white" : "bg-gray-100 border-gray-200 text-gray-500"}`}
            >
              {opt.id}
            </div>
            <div className="flex-1 min-w-0 mt-1">
              <RichTextReadOnly content={opt.text} />
            </div>
            {badge && (
              <div className="mt-1">
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full shrink-0 ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
