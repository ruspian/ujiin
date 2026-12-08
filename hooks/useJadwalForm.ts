"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createExam, updateExam } from "@/actions/exam";
import {
  buildAutoTitle,
  buildExamPayload,
  buildInitialValues,
  calcDurationMinutes,
  isBasicInfoComplete,
  type ExamStatus,
  type JadwalFormValues,
} from "@/lib/jadwal-form";
import type { JadwalFormProps } from "@/types/exam";

type Options = Pick<
  JadwalFormProps,
  "subjects" | "classes" | "examTypes" | "academicYears" | "initialData"
>;

/** State dan aksi form jadwal ujian (2 langkah: info dasar, pilih kelas). */
export const useJadwalForm = ({
  subjects,
  classes,
  examTypes,
  academicYears,
  initialData,
}: Options) => {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // null = judul otomatis; terisi = diubah manual (atau jadwal lama yang diedit)
  const [manualTitle, setManualTitle] = useState<string | null>(
    initialData?.title ? initialData.title : null,
  );
  const [values, setValues] = useState<JadwalFormValues>(() =>
    buildInitialValues(initialData, academicYears),
  );
  const [selectedClasses, setSelectedClasses] = useState<string[]>(
    initialData?.classes?.map((c) => c.id) || [],
  );

  const autoTitle = useMemo(
    () =>
      buildAutoTitle({
        subjects,
        examTypes,
        academicYears,
        classes,
        selectedClasses,
        values,
      }),
    [subjects, examTypes, academicYears, classes, selectedClasses, values],
  );
  const title = manualTitle ?? autoTitle;

  const setField = <K extends keyof JadwalFormValues>(key: K, value: JadwalFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const setTime = (field: "startTime" | "endTime", value: string) =>
    setValues((prev) => {
      const next = { ...prev, [field]: value };
      if (next.startTime && next.endTime) {
        next.duration = calcDurationMinutes(next.startTime, next.endTime);
      }
      return next;
    });

  const toggleClass = (id: string) =>
    setSelectedClasses((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );

  const nextStep = () => {
    if (!isBasicInfoComplete(title, values)) {
      toast.error("Harap isi semua kolom informasi dasar (yang ber-bintang)!");
      return;
    }
    setStep(2);
  };

  const prevStep = () => setStep((current) => current - 1);

  const submit = async () => {
    if (selectedClasses.length === 0) {
      toast.error("Pilih minimal 1 kelas peserta!");
      return;
    }

    setIsLoading(true);
    const status = (initialData?.status || "PUBLISHED") as ExamStatus;
    const payload = buildExamPayload(title, values, selectedClasses, status);
    const res = initialData?.id
      ? await updateExam({ ...payload, id: initialData.id })
      : await createExam(payload);

    if (!res.success) {
      toast.error(res.message);
      setIsLoading(false);
      return;
    }
    toast.success(res.message);
    router.push("/admin/jadwal");
    router.refresh();
  };

  return {
    step,
    isLoading,
    title,
    isAutoTitle: manualTitle === null,
    setManualTitle,
    values,
    setField,
    setTime,
    selectedClasses,
    toggleClass,
    nextStep,
    prevStep,
    submit,
  };
};
