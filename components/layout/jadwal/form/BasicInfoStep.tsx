import { UserCheck } from "lucide-react";
import type { JadwalFormValues } from "@/lib/jadwal-form";
import type { JadwalFormProps } from "@/types/exam";
import ExamOptions from "./ExamOptions";
import TimeSettings from "./TimeSettings";
import type { MasterItem } from "@/types/common";

const SELECT_BASE =
  "w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-800 focus:bg-white transition-colors appearance-none";

type BasicInfoStepProps = {
  subjects: JadwalFormProps["subjects"];
  examTypes: JadwalFormProps["examTypes"];
  teachers: MasterItem[];
  title: string;
  isAutoTitle: boolean;
  onTitleChange: (value: string) => void;
  onUseAutoTitle: () => void;
  values: JadwalFormValues;
  setField: <K extends keyof JadwalFormValues>(key: K, value: JadwalFormValues[K]) => void;
  setTime: (field: "startTime" | "endTime", value: string) => void;
};

/** Langkah 1: judul, mapel, kategori, pengawas, waktu, dan opsi ujian. */
export default function BasicInfoStep({
  subjects,
  examTypes,
  teachers,
  title,
  isAutoTitle,
  onTitleChange,
  onUseAutoTitle,
  values,
  setField,
  setTime,
}: BasicInfoStepProps) {
  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="space-y-1.5">
        <label className="text-sm font-semibold text-gray-800">
          Judul Ujian <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          placeholder="PTS Bahasa Indonesia X TKJ 2025/2026"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-800 focus:bg-white focus:ring-teal-500 focus:border-teal-500 transition-colors"
        />
        {isAutoTitle ? (
          <p className="text-xs text-gray-500">
            Judul terisi otomatis dari kategori, mata pelajaran, kelas, dan semester. Ketik untuk
            mengubah manual.
          </p>
        ) : (
          <button
            type="button"
            onClick={onUseAutoTitle}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Pakai judul otomatis lagi
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-gray-800 inline-block">
            Mata Pelajaran <span className="text-red-500">*</span>
          </label>
          <select
            value={values.subjectId}
            onChange={(e) => setField("subjectId", e.target.value)}
            className={`${SELECT_BASE} focus:ring-blue-500 focus:border-blue-500`}
          >
            <option value="">Pilih Mata Pelajaran</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-gray-800">
            Kategori Ujian <span className="text-red-500">*</span>
          </label>
          <select
            value={values.examTypeId}
            onChange={(e) => setField("examTypeId", e.target.value)}
            className={`${SELECT_BASE} focus:ring-teal-500 focus:border-teal-500`}
          >
            <option value="">Pilih Kategori</option>
            {examTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-gray-800 inline-flex items-center gap-1.5">
            <UserCheck size={14} /> Guru Pengawas (Opsional)
          </label>
          <select
            value={values.supervisorId}
            onChange={(e) => setField("supervisorId", e.target.value)}
            className={`${SELECT_BASE} focus:ring-emerald-500 focus:border-emerald-500`}
          >
            <option value="">Pilih Pengawas</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <TimeSettings
        values={values}
        onDateChange={(v) => setField("examDate", v)}
        onTimeChange={setTime}
        onDurationChange={(v) => setField("duration", v)}
      />

      <ExamOptions values={values} onChange={setField} />
    </div>
  );
}
