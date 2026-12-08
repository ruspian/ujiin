import { formatDateToInput, formatTimeToInput } from "@/lib/formatDateTime";
import type { JadwalFormProps } from "@/types/exam";

type InitialData = JadwalFormProps["initialData"];

export type JadwalFormValues = {
  subjectId: string;
  examTypeId: string;
  academicYearId: string;
  supervisorId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  duration: number;
  randomizeQuestions: boolean;
  shuffleOptions: boolean;
  showResult: boolean;
};

export type ExamStatus = "DRAFT" | "PUBLISHED" | "COMPLETED";

const WITA_OFFSET = "+08:00";
const MINUTES_PER_DAY = 24 * 60;

export const buildInitialValues = (
  initialData: InitialData,
  academicYears: JadwalFormProps["academicYears"],
): JadwalFormValues => ({
  subjectId: initialData?.subjectId || "",
  examTypeId: initialData?.examTypeId || "",
  academicYearId:
    initialData?.academicYearId || academicYears.find((y) => y.active)?.id || "",
  supervisorId: initialData?.supervisorId || "",
  examDate: initialData?.startTime ? formatDateToInput(initialData.startTime) : "",
  startTime: initialData?.startTime ? formatTimeToInput(initialData.startTime) : "07:00",
  endTime: initialData?.endTime ? formatTimeToInput(initialData.endTime) : "09:00",
  duration: initialData?.duration || 0,
  randomizeQuestions: initialData?.randomizeQuestions ?? true,
  shuffleOptions: initialData?.shuffleOptions ?? false,
  showResult: initialData?.showResult ?? false,
});

const toMinutes = (time: string): number => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

/** Durasi (menit) antara dua jam "HH:MM"; jam selesai lebih kecil dianggap lewat tengah malam. */
export const calcDurationMinutes = (startTime: string, endTime: string): number => {
  const start = toMinutes(startTime);
  const end = toMinutes(endTime);
  return end < start ? end + MINUTES_PER_DAY - start : end - start;
};

type AutoTitleInput = {
  subjects: JadwalFormProps["subjects"];
  examTypes: JadwalFormProps["examTypes"];
  academicYears: JadwalFormProps["academicYears"];
  classes: JadwalFormProps["classes"];
  selectedClasses: string[];
  values: Pick<JadwalFormValues, "subjectId" | "examTypeId" | "academicYearId">;
};

/** Judul otomatis: jenis ujian + mapel + kelas (maks. 3) + semester + tahun. */
export const buildAutoTitle = ({
  subjects,
  examTypes,
  academicYears,
  classes,
  selectedClasses,
  values,
}: AutoTitleInput): string => {
  const subject = subjects.find((s) => s.id === values.subjectId);
  const examType = examTypes.find((t) => t.id === values.examTypeId);
  const year = academicYears.find((y) => y.id === values.academicYearId);
  const classNames = classes.filter((c) => selectedClasses.includes(c.id)).map((c) => c.name);

  return [
    examType?.code ?? examType?.name,
    subject?.shortName || subject?.name,
    classNames.length > 0 && classNames.length <= 3 ? classNames.join("/") : "",
    year ? `${year.semester} ${year.year}` : "",
  ]
    .filter(Boolean)
    .join(" ");
};

export const isBasicInfoComplete = (title: string, values: JadwalFormValues): boolean =>
  Boolean(
    title.trim() &&
      values.subjectId &&
      values.examTypeId &&
      values.academicYearId &&
      values.examDate &&
      values.startTime &&
      values.endTime,
  );

export const buildExamPayload = (
  title: string,
  values: JadwalFormValues,
  selectedClasses: string[],
  status: ExamStatus,
) => ({
  title: title.trim(),
  subjectId: values.subjectId,
  examTypeId: values.examTypeId,
  academicYearId: values.academicYearId,
  startTime: `${values.examDate}T${values.startTime}:00${WITA_OFFSET}`,
  endTime: `${values.examDate}T${values.endTime}:00${WITA_OFFSET}`,
  duration: values.duration,
  randomizeQuestions: values.randomizeQuestions,
  shuffleOptions: values.shuffleOptions,
  showResult: values.showResult,
  supervisorId: values.supervisorId === "" ? undefined : values.supervisorId,
  status,
  classes: selectedClasses,
});
