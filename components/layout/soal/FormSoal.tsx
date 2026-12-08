"use client";

import RichTextEditor from "@/components/layout/shared/RichTextEditor";
import { useQuestionForm } from "@/hooks/useQuestionForm";
import type { ExtendedFormSoalProps } from "@/types/question";
import ChoiceEditor from "./form/ChoiceEditor";
import EssayEditor from "./form/EssayEditor";
import MatchingEditor from "./form/MatchingEditor";
import QuestionFormActions from "./form/QuestionFormActions";
import QuestionHeaderFields from "./form/QuestionHeaderFields";
import TrueFalseEditor from "./form/TrueFalseEditor";

export default function FormSoal(props: ExtendedFormSoalProps) {
  const form = useQuestionForm(props);
  const { questionType } = form;

  return (
    <form
      onSubmit={form.submit}
      className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
    >
      <QuestionHeaderFields
        questionType={questionType}
        onTypeChange={form.setQuestionType}
        typeLocked={form.isEditing}
        score={form.score}
        onScoreChange={form.setScore}
        matchingTotal={form.matchingTotal}
      />

      <div className="p-6 space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-bold text-gray-800">
            Teks Soal <span className="text-red-500">*</span>
          </label>
          <RichTextEditor content={form.text} onChange={form.setText} />
        </div>

        <hr className="border-gray-100" />

        {(questionType === "MULTIPLE_CHOICE" || questionType === "MULTIPLE_CHOICE_COMPLEX") && (
          <ChoiceEditor
            complex={questionType === "MULTIPLE_CHOICE_COMPLEX"}
            options={form.options}
            onOptionChange={form.setOptionText}
            correctSingle={form.correctSingle}
            onSelectSingle={form.setCorrectSingle}
            correctMultiple={form.correctMultiple}
            onToggleMultiple={form.toggleCorrectMultiple}
          />
        )}
        {questionType === "TRUE_FALSE" && (
          <TrueFalseEditor value={form.trueFalse} onChange={form.setTrueFalse} />
        )}
        {questionType === "ESSAY" && (
          <EssayEditor value={form.essayAnswer} onChange={form.setEssayAnswer} />
        )}
        {questionType === "MATCHING" && (
          <MatchingEditor
            pairs={form.matchingPairs}
            canRemove={form.canRemoveMatchingPair}
            onAdd={form.addMatchingPair}
            onRemove={form.removeMatchingPair}
            onUpdate={form.updateMatchingPair}
          />
        )}
      </div>

      <QuestionFormActions
        isLoading={form.isLoading}
        isEditing={form.isEditing}
        onCancel={form.cancel}
      />
    </form>
  );
}
