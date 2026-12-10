"use client";

import { Props } from "@/types/question";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Sparkles } from "lucide-react";

const AiGeneratorModal = dynamic(() => import("@/components/layout/soal/AiGeneratorModal"), { ssr: false });

const ImportExcelButton = dynamic(
  () => import("@/components/layout/soal/ImportExcelButton"),
  {
    ssr: false,
    loading: () => (
      <div className="h-10 w-32 bg-gray-100 animate-pulse rounded-xl" />
    ),
  },
);

export default function ImportExcelWrapper({
  subjectId,
  classId,
  typeId,
  aiEnabled = false,
}: Props & { aiEnabled?: boolean }) {
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <>
      {aiEnabled && (
        <button
          onClick={() => setAiOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-violet-100 px-4 py-2 text-sm font-bold text-violet-700 transition-colors hover:bg-violet-200"
        >
          <Sparkles size={18} />
          Soal AI
        </button>
      )}
      <ImportExcelButton
        subjectId={subjectId}
        classId={classId}
        typeId={typeId}
      />
      {aiOpen && (
        <AiGeneratorModal
          subjectId={subjectId}
          classId={classId}
          typeId={typeId}
          onClose={() => setAiOpen(false)}
        />
      )}
    </>
  );
}
