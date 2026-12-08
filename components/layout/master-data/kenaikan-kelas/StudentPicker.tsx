import { AlertTriangle, CheckSquare, Search, Square, Users } from "lucide-react";
import type { StudentItem } from "@/types/kenaikan-kelas";

type StudentPickerProps = {
  hasClassAsal: boolean;
  availableCount: number;
  students: StudentItem[];
  selectedIds: string[];
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onToggleAll: () => void;
  onToggleStudent: (id: string) => void;
};

type EmptyStateProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
};

const EmptyState = ({ icon, title, description }: EmptyStateProps) => (
  <div className="p-20 text-center flex flex-col items-center justify-center text-gray-400 gap-3">
    <div className="h-16 w-16 rounded-full bg-gray-50 flex items-center justify-center">{icon}</div>
    <div>
      <p className="font-bold text-gray-700 text-sm">{title}</p>
      <p className="text-xs text-gray-400 mt-0.5">{description}</p>
    </div>
  </div>
);

/** Langkah 2: cari dan centang siswa kelas asal. */
export default function StudentPicker({
  hasClassAsal,
  availableCount,
  students,
  selectedIds,
  searchTerm,
  onSearchChange,
  onToggleAll,
  onToggleStudent,
}: StudentPickerProps) {
  const allSelected = selectedIds.length === students.length && students.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden lg:col-span-2 flex flex-col">
      <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
          Langkah 2: Pilih Siswa ({selectedIds.length} Terpilih)
        </h3>

        <div className="relative w-full sm:max-w-xs">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
            <Search size={16} />
          </div>
          <input
            type="text"
            placeholder="Cari nama atau NISN..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            disabled={availableCount === 0}
            className="block w-full rounded-xl border-gray-200 bg-white py-1.5 pl-9 pr-3 text-xs placeholder-gray-400 focus:border-teal-500 focus:ring-teal-500 disabled:opacity-50"
          />
        </div>
      </div>

      {!hasClassAsal ? (
        <EmptyState
          icon={<AlertTriangle size={28} className="text-gray-300" />}
          title="Pilih Kelas Asal"
          description="Silakan pilih kelas di panel kiri untuk menampilkan data siswa."
        />
      ) : availableCount === 0 ? (
        <EmptyState
          icon={<Users size={28} className="text-gray-300" />}
          title="Kelas Kosong"
          description="Tidak ada siswa aktif yang terdaftar di kelas ini."
        />
      ) : (
        <div className="overflow-x-auto max-h-120 overflow-y-auto">
          <table className="w-full min-w-[560px] text-left text-xs border-collapse">
            <thead className="bg-gray-50 text-gray-500 font-bold sticky top-0 z-10 shadow-[0_1px_0_0_#e5e7eb]">
              <tr>
                <th className="p-4 w-12 text-center">
                  <button
                    type="button"
                    onClick={onToggleAll}
                    className="text-teal-600 transition-transform"
                  >
                    {allSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                  </button>
                </th>
                <th className="p-4">NISN</th>
                <th className="p-4">Nama Lengkap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.map((student) => {
                const isChecked = selectedIds.includes(student.id);
                return (
                  <tr
                    key={student.id}
                    onClick={() => onToggleStudent(student.id)}
                    className={`cursor-pointer transition-colors ${isChecked ? "bg-teal-50/40 hover:bg-teal-50/70" : "hover:bg-gray-50"}`}
                  >
                    <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleStudent(student.id)}
                        className="text-teal-600"
                      >
                        {isChecked ? <CheckSquare size={18} /> : <Square size={18} />}
                      </button>
                    </td>
                    <td className="p-4 font-mono font-medium text-gray-600">{student.nisn}</td>
                    <td className="p-4 font-bold text-gray-900">{student.name}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
