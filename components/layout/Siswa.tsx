"use client";

import { useState, useEffect } from "react";
import {
  Search,
  Edit2,
  Trash2,
  Plus,
  Users,
  FileSpreadsheet,
  Dices,
  Printer,
  Key,
} from "lucide-react";
import { useDebounce } from "use-debounce";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Pagination from "./Pagination";
import AddStudentModal from "./AddStudentModal";
import EditStudentModal from "./EditStudentModal";
import DeleteStudentModal from "./DeleteStudentModal";
import { SiswaClientProps, StudentData } from "@/types/student";
import ImportStudentModal from "./ImportStudentModal";
import MasterAdminNavbar from "./MasterAdminNavbar";
import ManageSessionModal from "./ManageSessionModal";
import CetakKartuModal from "./CetakKartuModal";
import ResetPasswordModal from "./ResetPasswordModal";

export default function Siswa({
  students,
  classes,
  totalCount,
  totalPages,
  currentPage,
  religions,
}: SiswaClientProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch] = useDebounce(searchTerm, 500);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isModalEditOpen, setIsModalEditOpen] = useState(false);
  const [isModalDeleteOpen, setIsModalDeleteOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentData | null>(
    null,
  );
  const [isModalImportOpen, setIsModalImportOpen] = useState(false);
  const [isModalSessionOpen, setIsModalSessionOpen] = useState(false);
  const [isModalCetakOpen, setIsModalCetakOpen] = useState(false);
  const [isModalResetOpen, setIsModalResetOpen] = useState(false);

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Data Master</h1>
        <p className="text-sm text-gray-500">
          Kelola data inti untuk Kelas, Siswa, dan Mata Pelajaran.
        </p>
      </div>

      <div className="border-b border-gray-200">
        <MasterAdminNavbar active="siswa" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="block w-full rounded-xl border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm placeholder-gray-400 focus:border-teal-500 focus:ring-teal-500 shadow-sm transition-all"
            placeholder="Cari nama atau NISN..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 [&>button]:grow [&>button]:whitespace-nowrap sm:[&>button]:grow-0">
          <button
            onClick={() => setIsModalSessionOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-all active:scale-95"
          >
            <Dices size={18} />
            Atur Sesi
          </button>

          <button
            onClick={() => setIsModalCetakOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 transition-all active:scale-95"
          >
            <Printer size={18} />
            Cetak Kartu
          </button>

          <button
            onClick={() => setIsModalImportOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-all active:scale-95"
          >
            <FileSpreadsheet size={18} />
            Import Excel
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 transition-all active:scale-95"
          >
            <Plus size={18} />
            Tambah Siswa
          </button>
        </div>
      </div>

      {isModalOpen && (
        <AddStudentModal
          setIsModalOpen={setIsModalOpen}
          classes={classes}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
          religions={religions}
        />
      )}

      {isModalEditOpen && (
        <EditStudentModal
          studentData={selectedStudent!}
          setIsModalEditOpen={setIsModalEditOpen}
          classes={classes}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
          religions={religions}
        />
      )}

      {isModalDeleteOpen && (
        <DeleteStudentModal
          studentData={selectedStudent!}
          setIsModalDeleteOpen={setIsModalDeleteOpen}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
        />
      )}

      {isModalImportOpen && (
        <ImportStudentModal
          setIsModalImportOpen={setIsModalImportOpen}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
        />
      )}

      {isModalSessionOpen && (
        <ManageSessionModal
          classes={classes}
          setIsModalSessionOpen={setIsModalSessionOpen}
          isSubmitting={isSubmitting}
          setIsSubmitting={setIsSubmitting}
        />
      )}

      {isModalCetakOpen && (
        <CetakKartuModal
          classes={classes}
          setIsModalCetakOpen={setIsModalCetakOpen}
        />
      )}

      {isModalResetOpen && selectedStudent && (
        <ResetPasswordModal
          studentData={selectedStudent}
          setIsModalResetOpen={setIsModalResetOpen}
        />
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-6 py-4 font-semibold">NISN</th>
                <th className="px-6 py-4 font-semibold">Nama Lengkap</th>
                <th className="px-6 py-4 font-semibold">Kelas</th>
                <th className="px-6 py-4 font-semibold">Agama</th>
                <th className="px-6 py-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.length > 0 ? (
                students.map((student) => (
                  <tr
                    key={student.id}
                    className="hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-6 py-4 font-mono text-xs text-gray-600">
                      {student.nisn}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {student.name}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                        {student.className}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-bold text-green-700">
                        {student.religionName || " "}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsModalResetOpen(true);
                          }}
                          title="Reset Password"
                          className="p-2 text-gray-400 hover:text-orange-500 transition-colors"
                        >
                          <Key size={16} />
                        </button>

                        <button
                          onClick={() =>
                            window.open(
                              `/cetak/siswa/${student.id}`,
                              "_blank",
                            )
                          }
                          title="Cetak kartu siswa ini (password diganti baru)"
                          className="p-2 text-gray-400 hover:text-orange-500 transition-colors"
                        >
                          <Printer size={16} />
                        </button>

                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsModalEditOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-teal-600 transition-colors"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsModalDeleteOpen(true);
                          }}
                          className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-10 text-center">
                    <div className="flex flex-col items-center justify-center space-y-4">
                      <div className="flex h-20 w-20 items-center justify-center rounded-[2rem] bg-gray-50 text-gray-400">
                        <Users size={32} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xl font-black text-gray-900">
                          Siswa tidak ditemukan
                        </p>
                        <p className="text-sm font-medium text-gray-500">
                          Data siswa masih kosong atau kata kunci tidak cocok.
                        </p>
                      </div>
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
          data="Siswa"
        />
      </div>
    </div>
  );
}
