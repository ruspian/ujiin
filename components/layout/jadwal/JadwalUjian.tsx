"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Edit2,
  Trash2,
  Plus,
  CalendarClock,
  BookOpen,
  Clock,
  Users,
  CheckCircle2,
  KeyRound,
  Copy,
  RefreshCw,
  Loader2,
  UserCheck,
  Eraser,
  CalendarPlus,
} from "lucide-react";
import { useDebounce } from "use-debounce";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Pagination from "@/components/layout/shared/Pagination";
import { ExamData, JadwalUjianClientProps } from "@/types/exam";
import DeleteJadwalModal from "@/components/layout/jadwal/DeleteJadwalModal";
import BuatSusulanModal from "@/components/layout/jadwal/BuatSusulanModal";
import HapusHasilUjianModal from "@/components/layout/jadwal/HapusHasilUjianModal";
import { formatDateTime } from "@/lib/formatDateTime";
import { toast } from "sonner";
import { generateExamToken } from "@/actions/ujian";
import { useConfirm } from "@/hooks/useConfirm";

export default function JadwalUjian({
  exams,
  totalCount,
  totalPages,
  currentPage,
  classes,
  academicYears,
  filters,
}: JadwalUjianClientProps) {
  const { confirm, dialog } = useConfirm();
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch] = useDebounce(searchTerm, 500);

  const [isModalDeleteOpen, setIsModalDeleteOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ExamData | null>(null);
  const [resultsTarget, setResultsTarget] = useState<ExamData | null>(null);
  const [makeupTarget, setMakeupTarget] = useState<ExamData | null>(null);

  const [loadingTokenId, setLoadingTokenId] = useState<string | null>(null);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    const currentSearch = params.get("search") || "";

    if (debouncedSearch !== currentSearch) {
      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      } else {
        params.delete("search");
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    }
  }, [debouncedSearch, pathname, router, searchParams]);

  const setFilter = (key: "tahun" | "kelas" | "status", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const selectClass =
    "rounded-xl border-gray-200 bg-white py-2.5 pl-3 pr-8 text-sm text-gray-700 shadow-sm focus:border-teal-500 focus:ring-teal-500";

  const handleGenerateToken = async (examId: string) => {
    setLoadingTokenId(examId);
    try {
      const result = await generateExamToken(examId);
      if (result.success) {
        toast.success(result.message);
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Terjadi kesalahan!",
      );
    } finally {
      setLoadingTokenId(null);
    }
  };

  const handleCopyToken = (token: string, examId: string) => {
    navigator.clipboard.writeText(token);
    setCopiedTokenId(examId);
    toast.success("Token berhasil disalin!");
    setTimeout(() => setCopiedTokenId(null), 2000);
  };

  const regenerateToken = async (examId: string) => {
    const ok = await confirm({
      title: "Generate ulang token?",
      message: "Token lama langsung tidak berlaku. Siswa yang belum masuk harus memakai token baru.",
      confirmLabel: "Ya, generate ulang",
      tone: "warning",
    });
    if (ok) await handleGenerateToken(examId);
  };

  return (
    <div className="space-y-6">
      {dialog}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Jadwal Ujian</h1>
        <p className="text-sm text-gray-500">
          Kelola jadwal ujian, sesi, dan peserta kelas.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full rounded-xl border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm placeholder-gray-400 focus:border-teal-500 focus:ring-teal-500 shadow-sm transition-all"
            placeholder="Cari judul ujian atau mapel..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter tahun ajaran"
            value={filters?.tahun ?? ""}
            onChange={(e) => setFilter("tahun", e.target.value)}
            className={selectClass}
          >
            <option value="semua">Semua tahun ajaran</option>
            {academicYears.map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter kelas"
            value={filters?.kelas ?? ""}
            onChange={(e) => setFilter("kelas", e.target.value)}
            className={selectClass}
          >
            <option value="">Semua kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter status"
            value={filters?.status ?? ""}
            onChange={(e) => setFilter("status", e.target.value)}
            className={selectClass}
          >
            <option value="">Semua status</option>
            <option value="DRAFT">Draf</option>
            <option value="PUBLISHED">Terbit</option>
            <option value="COMPLETED">Selesai</option>
          </select>
        </div>

        <button
          onClick={() => router.push("/admin/jadwal/buat")}
          className="btn btn-primary"
        >
          <Plus size={16} /> Buat Jadwal
        </button>
      </div>

      {isModalDeleteOpen && selectedItem && (
        <DeleteJadwalModal
          itemData={selectedItem}
          setIsModalDeleteOpen={setIsModalDeleteOpen}
        />
      )}

      {makeupTarget && (
        <BuatSusulanModal
          exam={makeupTarget}
          onClose={() => setMakeupTarget(null)}
        />
      )}

      {resultsTarget && (
        <HapusHasilUjianModal
          itemData={{
            id: resultsTarget.id,
            title: resultsTarget.title,
            attemptCount: resultsTarget._count.attempts,
          }}
          onClose={() => setResultsTarget(null)}
        />
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="block w-full text-left text-sm md:table md:min-w-[760px]">
            <thead className="hidden bg-gray-50 text-xs text-gray-500 md:table-header-group">
              <tr>
                <th className="px-6 py-4 font-semibold w-[35%]">
                  Informasi Ujian
                </th>
                <th className="px-6 py-4 font-semibold">Pelaksanaan</th>
                <th className="px-6 py-4 font-semibold">Kelas & Status</th>
                <th className="px-6 py-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="block divide-y divide-gray-200 md:table-row-group md:divide-gray-100">
              {exams.length > 0 ? (
                exams.map((item) => (
                  <tr
                    key={item.id}
                    className="block hover:bg-gray-50/50 md:table-row"
                  >
                    <td className="block px-4 py-3 md:table-cell md:px-6 md:py-4">
                      <div className="font-bold text-gray-900 mb-1 text-base">
                        {item.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                        <span className="badge badge-teal">
                          {item.examType.code}
                        </span>
                        {item.parentExamId && (
                          <span className="badge badge-amber">Susulan</span>
                        )}
                        <span>•</span>
                        <span className="flex items-center gap-1 font-medium">
                          <BookOpen size={12} /> {item.subject.name}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-400">
                          Token:
                        </span>
                        {item.token ? (
                          <div className="flex items-center gap-1.5">
                            <code className="bg-teal-50 text-teal-700 font-bold tracking-[0.15em] px-2 py-0.5 rounded text-xs border border-teal-100">
                              {item.token}
                            </code>
                            <button
                              onClick={() =>
                                handleCopyToken(item.token!, item.id)
                              }
                              className="p-1 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded transition-colors"
                              title="Salin Token"
                            >
                              {copiedTokenId === item.id ? (
                                <CheckCircle2
                                  size={14}
                                  className="text-emerald-500"
                                />
                              ) : (
                                <Copy size={14} />
                              )}
                            </button>
                            <button
                              onClick={() => regenerateToken(item.id)}
                              disabled={loadingTokenId === item.id}
                              className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-50"
                              title="Generate Ulang Token"
                            >
                              <RefreshCw
                                size={14}
                                className={
                                  loadingTokenId === item.id
                                    ? "animate-spin"
                                    : ""
                                }
                              />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleGenerateToken(item.id)}
                            disabled={loadingTokenId === item.id}
                            className="flex items-center gap-1 text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-0.5 rounded font-bold transition-colors disabled:opacity-50"
                          >
                            {loadingTokenId === item.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <KeyRound size={12} />
                            )}
                            Generate
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="block px-4 py-3 md:table-cell md:px-6 md:py-4 text-gray-600 align-top">
                      <div className="flex flex-col gap-2 mt-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <CalendarClock
                            size={14}
                            className="text-gray-400 shrink-0"
                          />
                          <span>{formatDateTime(item.startTime)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <Clock size={14} className="shrink-0" />
                          <span>Batas: {formatDateTime(item.endTime)}</span>
                        </div>

                        <div className=" flex items-center gap-1.5 text-xs">
                          <div className="flex items-center justify-center ">
                            <UserCheck size={14} />
                          </div>
                          <span className="text-gray-500">Pengawas:</span>
                          {item.supervisor ? (
                            <span className="font-bold text-gray-800">
                              {item.supervisor.name}
                            </span>
                          ) : (
                            <span className="badge badge-amber">
                              Belum Ditugaskan
                            </span>
                          )}
                        </div>

                        <div className="badge mt-1 w-max">
                          Durasi: {item.duration} Menit
                        </div>
                      </div>
                    </td>

                    <td className="block px-4 py-3 md:table-cell md:px-6 md:py-4 align-top">
                      <div className="flex flex-col gap-3 mt-1">
                        <div className="flex items-start gap-1.5 text-xs text-gray-600">
                          <Users
                            size={14}
                            className="mt-0.5 shrink-0 text-gray-400"
                          />
                          <div className="flex flex-wrap gap-1">
                            {item.classes.map((c) => (
                              <span
                                key={c.id}
                                className="badge"
                              >
                                {c.name}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          {item.status === "DRAFT" && (
                            <span className="badge badge-amber">
                              <Edit2 size={10} /> Draf
                            </span>
                          )}
                          {item.status === "PUBLISHED" && (
                            <span className="badge badge-teal">
                              <CheckCircle2 size={10} /> Terbit
                            </span>
                          )}
                          {item.status === "COMPLETED" && (
                            <span className="badge">
                              <CheckCircle2 size={10} /> Selesai
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="block px-4 py-3 md:table-cell md:px-6 md:py-4 text-left align-top md:text-right">
                      <div className="flex justify-end gap-2 mt-1">
                        <button
                          title="Input Soal"
                          className="btn btn-secondary px-2.5 py-1 text-xs"
                        >
                          {item._count.questions} Soal
                        </button>

                        <button
                          onClick={() =>
                            router.push(`/admin/jadwal/edit/${item.id}`)
                          }
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                        >
                          <Edit2 size={16} />
                        </button>

                        <button
                          type="button"
                          title="Buat jadwal susulan"
                          aria-label="Buat jadwal susulan"
                          onClick={() => setMakeupTarget(item)}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-teal-600 hover:bg-teal-50 hover:border-teal-200 transition-colors"
                        >
                          <CalendarPlus size={16} />
                        </button>

                        {item._count.attempts > 0 && (
                          <button
                            type="button"
                            title="Hapus hasil kerja siswa"
                            aria-label="Hapus hasil kerja siswa"
                            onClick={() => setResultsTarget(item)}
                            className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-orange-600 hover:bg-orange-50 hover:border-orange-200 transition-colors"
                          >
                            <Eraser size={16} />
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setIsModalDeleteOpen(true);
                          }}
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="block p-8 text-center md:table-cell md:p-16">
                    <div className="flex flex-col items-center justify-center">
                      <CalendarClock size={40} className="text-gray-300 mb-3" />
                      <p className="text-gray-500 font-medium">
                        Belum ada jadwal ujian.
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        Klik &quot;Buat Jadwal&quot; untuk menambahkan.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={currentPage}
          totalCount={totalCount}
          totalPages={totalPages}
          data="Jadwal Ujian"
        />
      </div>
    </div>
  );
}
