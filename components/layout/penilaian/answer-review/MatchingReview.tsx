import { CheckCircle2, XCircle } from "lucide-react";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import { parseMatchPairs } from "@/lib/student-answers";
import type { ReviewProps } from "./types";

/** Menjodohkan: kunci tiap pasangan vs jawaban siswa. */
export default function MatchingReview({ question, answer }: ReviewProps) {
  const correctPairs = parseMatchPairs(question.correctAnswer);
  const studentMatches = (answer as Record<string, string>) || {};

  return (
    <div className="space-y-4">
      <h4 className="text-xs font-bold text-gray-500">Detail Pasangan Menjodohkan:</h4>
      {correctPairs.map((pair, i) => {
        const studentAnswerRight = studentMatches[pair.left];
        const isCorrect = studentAnswerRight === pair.right;
        const isAttempted = !!studentAnswerRight;

        return (
          <div key={i} className="flex flex-col gap-2 p-4 bg-white border border-gray-200 rounded-2xl">
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
              <span className="text-xs font-bold text-gray-400 block mb-1">SOAL SISI KIRI</span>
              <RichTextReadOnly content={pair.left} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
              <div className="p-3 bg-blue-50/50 border border-blue-100 border-dashed rounded-xl relative">
                <span className="text-xs font-bold text-blue-500 block mb-1">
                  KUNCI JAWABAN BENAR
                </span>
                <RichTextReadOnly content={pair.right} />
              </div>

              <div
                className={`p-3 border rounded-xl relative ${
                  !isAttempted
                    ? "bg-gray-50 border-gray-200"
                    : isCorrect
                      ? "bg-emerald-50 border-emerald-300"
                      : "bg-red-50 border-red-300"
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <span
                    className={`text-xs font-bold ${!isAttempted ? "text-gray-400" : isCorrect ? "text-emerald-600" : "text-red-600"}`}
                  >
                    JAWABAN SISWA
                  </span>
                  {isAttempted &&
                    (isCorrect ? (
                      <CheckCircle2 size={14} className="text-emerald-500" />
                    ) : (
                      <XCircle size={14} className="text-red-500" />
                    ))}
                </div>
                {!isAttempted ? (
                  <span className="text-sm text-gray-400 italic">Tidak dijawab</span>
                ) : (
                  <RichTextReadOnly content={studentAnswerRight} />
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
