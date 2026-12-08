import { AlertCircle, CheckCircle2 } from "lucide-react";
import RichTextReadOnly from "@/components/layout/shared/RichTextReadOnly";
import { isAnswered } from "@/lib/student-answers";
import type { ReviewProps } from "./types";

/** Esai: jawaban siswa dan rubrik. */
export default function EssayReview({ question, answer }: ReviewProps) {
  const answered = isAnswered(answer);

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-2">
          Jawaban Siswa{" "}
          {answered ? (
            <CheckCircle2 size={14} className="text-emerald-500" />
          ) : (
            <AlertCircle size={14} className="text-red-400" />
          )}
        </h4>
        <div className="w-full p-4 bg-white border border-gray-300 rounded-2xl min-h-25 whitespace-pre-wrap text-sm text-gray-800">
          {answered ? (
            String(answer)
          ) : (
            <span className="text-gray-400 italic">Siswa tidak mengisi jawaban.</span>
          )}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-bold text-blue-500 mb-2">Kunci Jawaban / Rubrik Penilaian</h4>
        <div className="w-full p-4 bg-blue-50/50 border border-blue-200 border-dashed rounded-2xl text-sm">
          <RichTextReadOnly content={question.correctAnswer} />
        </div>
      </div>
    </div>
  );
}
