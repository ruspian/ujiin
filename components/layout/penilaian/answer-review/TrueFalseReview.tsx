import type { ReviewProps } from "./types";

const CHOICES = ["BENAR", "SALAH"] as const;

const styleFor = (isStudentChoice: boolean, isCorrectKey: boolean): string => {
  if (isStudentChoice && isCorrectKey) {
    return "bg-emerald-50 border-emerald-500 text-emerald-700 ring-2 ring-emerald-100";
  }
  if (isStudentChoice) return "bg-red-50 border-red-500 text-red-700 ring-2 ring-red-100";
  if (isCorrectKey) return "bg-blue-50 border-blue-400 text-blue-700 border-dashed";
  return "bg-white border-gray-200 text-gray-400";
};

/** Benar/Salah: pilihan siswa vs kunci. */
export default function TrueFalseReview({ question, answer }: ReviewProps) {
  return (
    <div className="flex gap-4">
      {CHOICES.map((opt) => {
        const isStudentChoice = answer === opt;
        const isCorrectKey = question.correctAnswer === opt;

        return (
          <div
            key={opt}
            className={`flex-1 p-4 rounded-2xl border-2 font-bold text-center flex flex-col gap-1 items-center justify-center ${styleFor(isStudentChoice, isCorrectKey)}`}
          >
            <span>{opt}</span>
            {isStudentChoice && (
              <span className="text-xs font-bold bg-gray-900 text-white px-2 py-0.5 rounded-md mt-1">
                Siswa
              </span>
            )}
            {isCorrectKey && !isStudentChoice && (
              <span className="text-xs font-bold bg-blue-200 text-blue-800 px-2 py-0.5 rounded-md mt-1">
                Kunci
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
