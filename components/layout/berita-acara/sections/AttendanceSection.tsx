import { CheckCircle2, RefreshCw, X } from "lucide-react";
import QrImage from "@/components/layout/shared/QrImage";
import type { AttendanceState, BeritaAcaraFormState } from "@/types/berita-acara";

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Makassar",
  });

type AttendanceSectionProps = {
  attendance: AttendanceState | null;
  form: BeritaAcaraFormState | null;
  onRotateCode: () => void;
  onMarkPresent: (studentId: string, name: string) => void;
  onRemove: (studentId: string, name: string) => void;
};

/** QR/kode absen dan daftar siswa yang sudah absen. */
export default function AttendanceSection({
  attendance,
  form,
  onRotateCode,
  onMarkPresent,
  onRemove,
}: AttendanceSectionProps) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold text-gray-900">Absen Siswa</h2>
      {!attendance ? (
        <p className="mt-4 text-sm text-gray-500">Memuat...</p>
      ) : (
        <div className="mt-4 grid gap-6 md:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-center gap-3 rounded-xl bg-gray-50 p-4">
            <QrImage value={attendance.qr} size="220px" className="rounded-lg bg-white" />
            <div className="text-center">
              <p className="text-xs font-semibold text-gray-500">Kode absen</p>
              <p className="font-mono text-3xl font-bold tracking-[0.3em] text-gray-900">
                {attendance.code}
              </p>
            </div>
            <button type="button" onClick={onRotateCode} className="btn btn-secondary text-xs">
              <RefreshCw size={14} /> Ganti kode
            </button>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-gray-700">
                Hadir {attendance.hadir} dari {attendance.total} siswa
              </p>
            </div>
            {form && !form.hasAbsensiTemplate && (
              <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                Admin belum mengaktifkan template daftar hadir.
              </p>
            )}
            <div className="max-h-96 overflow-y-auto rounded-xl border border-gray-100">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-2">Nama</th>
                    <th className="px-4 py-2">Kelas</th>
                    <th className="px-4 py-2 text-right">Absen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {attendance.rows.map((r) => (
                    <tr key={r.studentId}>
                      <td className="px-4 py-2">
                        <p className="font-semibold text-gray-900">{r.name}</p>
                        <p className="text-xs text-gray-400">{r.nisn}</p>
                      </td>
                      <td className="px-4 py-2 text-gray-600">{r.className}</td>
                      <td className="px-4 py-2 text-right">
                        {r.signedAt ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                              <CheckCircle2 size={14} /> {timeOf(r.signedAt)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onRemove(r.studentId, r.name)}
                              aria-label={`Hapus absen ${r.name}`}
                              title="Hapus absen"
                              className="rounded p-1 text-gray-300 hover:bg-red-50 hover:text-red-600"
                            >
                              <X size={14} />
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onMarkPresent(r.studentId, r.name)}
                            className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-bold text-gray-500 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
                          >
                            Tandai hadir
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
