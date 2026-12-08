import { Calendar, CheckCircle2, Users } from "lucide-react";

const STEPS = [
  { num: 1, title: "Info Dasar", icon: Calendar },
  { num: 2, title: "Pilih Kelas", icon: Users },
];

/** Penanda langkah form (aktif, selesai, belum). */
export default function StepTabs({ step }: { step: number }) {
  return (
    <div className="flex border-b border-gray-100 bg-gray-50/50">
      {STEPS.map((s) => {
        const Icon = s.icon;
        const isActive = step === s.num;
        const isDone = step > s.num;
        return (
          <div
            key={s.num}
            className={`flex-1 p-4 flex items-center justify-center gap-2 border-b-2 transition-colors ${isActive ? "border-teal-500 text-teal-700 bg-white" : isDone ? "border-teal-200 text-teal-500" : "border-transparent text-gray-400"}`}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${isActive ? "bg-teal-100" : isDone ? "bg-teal-500 text-white" : "bg-gray-200 text-gray-500"}`}
            >
              {isDone ? <CheckCircle2 size={14} /> : <Icon size={16} className="inline-block" />}
            </div>
            <span className="font-semibold text-sm hidden sm:block">{s.title}</span>
          </div>
        );
      })}
    </div>
  );
}
