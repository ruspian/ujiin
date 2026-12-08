import { Clock } from "lucide-react";
import type { JadwalFormValues } from "@/lib/jadwal-form";
import TimeSelect from "./TimeSelect";

type TimeSettingsProps = {
  values: JadwalFormValues;
  onDateChange: (value: string) => void;
  onTimeChange: (field: "startTime" | "endTime", value: string) => void;
  onDurationChange: (value: number) => void;
};

/** Tanggal, jam mulai/selesai, dan durasi (durasi dihitung otomatis dari jam). */
export default function TimeSettings({
  values,
  onDateChange,
  onTimeChange,
  onDurationChange,
}: TimeSettingsProps) {
  return (
    <div className="p-5 bg-gray-50/80 rounded-2xl border border-gray-200 shadow-sm">
      <h4 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
        <Clock size={18} className="text-gray-500" /> Pengaturan Waktu
      </h4>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 space-y-1.5">
          <label className="text-xs font-bold text-gray-600">
            Tanggal Pelaksanaan <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={values.examDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-semibold text-gray-800 focus:ring-teal-500 focus:border-teal-500 shadow-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-600">
            Jam Mulai <span className="text-red-500">*</span>
          </label>
          <TimeSelect value={values.startTime} onChange={(v) => onTimeChange("startTime", v)} />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-600">
            Jam Selesai <span className="text-red-500">*</span>
          </label>
          <TimeSelect value={values.endTime} onChange={(v) => onTimeChange("endTime", v)} />
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="w-1/3 min-w-37.5 space-y-1.5">
          <label className="text-xs font-bold text-gray-600 flex items-center gap-1.5">
            Durasi Pengerjaan
            {values.startTime && values.endTime && (
              <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded font-bold">
                Auto
              </span>
            )}
          </label>
          <div className="relative">
            <input
              type="number"
              value={values.duration}
              onChange={(e) => onDurationChange(parseInt(e.target.value) || 0)}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-bold text-center text-teal-700 focus:ring-teal-500 focus:border-teal-500 shadow-sm transition-all"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
              Menit
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
