"use client";

import { useJadwalForm } from "@/hooks/useJadwalForm";
import type { JadwalFormProps } from "@/types/exam";
import BasicInfoStep from "./form/BasicInfoStep";
import ClassPickerStep from "./form/ClassPickerStep";
import FormFooter from "./form/FormFooter";
import StepTabs from "./form/StepTabs";
import type { MasterItem } from "@/types/common";

type ExtendedJadwalFormProps = JadwalFormProps & {
  teachers: MasterItem[];
};

export default function JadwalForm({ teachers, ...options }: ExtendedJadwalFormProps) {
  const form = useJadwalForm(options);

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <StepTabs step={form.step} />

      <div className="p-6">
        {form.step === 1 && (
          <BasicInfoStep
            subjects={options.subjects}
            examTypes={options.examTypes}
            teachers={teachers}
            title={form.title}
            isAutoTitle={form.isAutoTitle}
            onTitleChange={form.setManualTitle}
            onUseAutoTitle={() => form.setManualTitle(null)}
            values={form.values}
            setField={form.setField}
            setTime={form.setTime}
          />
        )}
        {form.step === 2 && (
          <ClassPickerStep
            title={form.title}
            classes={options.classes}
            selectedClasses={form.selectedClasses}
            onToggle={form.toggleClass}
          />
        )}
      </div>

      <FormFooter
        step={form.step}
        isLoading={form.isLoading}
        isEditing={Boolean(options.initialData?.id)}
        onPrev={form.prevStep}
        onNext={form.nextStep}
        onSubmit={form.submit}
      />
    </div>
  );
}
