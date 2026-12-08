import type { MonitoringStats as Stats } from "@/lib/monitoring-rows";

type StatCardProps = { label: string; value: number; className?: string };

const StatCard = ({ label, value, className = "bg-white p-4 rounded-xl border border-gray-200" }: StatCardProps) => (
  <div className={`${className} min-w-0`}>
    <div className="min-w-0">
      <p className="text-xs font-bold text-gray-400 truncate">{label}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  </div>
);

/** Ringkasan jumlah siswa per status; kartu Terputus menyala bila ada yang putus. */
export default function MonitoringStats({ stats }: { stats: Stats }) {
  const disconnectedClass =
    stats.terputus > 0
      ? "p-3.5 sm:p-5 rounded-2xl border bg-amber-50 border-amber-300"
      : "p-3.5 sm:p-5 rounded-2xl border bg-white border-gray-200";

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <StatCard label="Belum Mulai" value={stats.belumMulai} />
      <StatCard label="Mengerjakan" value={stats.sedangMengerjakan} />
      <StatCard label="Selesai" value={stats.sudahSubmit} />
      <StatCard label="Pelanggaran" value={stats.bermasalah} />
      <StatCard label="Terputus" value={stats.terputus} className={disconnectedClass} />
    </div>
  );
}
