import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

import { Archive, ArrowLeft, PlusCircle } from "lucide-react";
import ImportExcelWrapper from "@/components/layout/soal/ImportExcelWrapper";
import { Prisma, QuestionType } from "@prisma/client";
import QuestionSearchFilter from "@/components/layout/soal/QuestionSearchFilter";
import Pagination from "@/components/layout/shared/Pagination";
import QuestionListTable from "@/components/layout/soal/QuestionListTable";
import ExamSimulationModal from "@/components/layout/soal/ExamSimulationModal";
import ExportWordButton from "@/components/layout/soal/ExportWordButton";
import TotalBobotIndicator from "@/components/layout/soal/TotalBobotIndicator";
import { getAiConfig } from "@/lib/ai-questions";
import ArchivedQuestionList from "@/components/layout/soal/ArchivedQuestionList";
import ConfirmActionButton from "@/components/ui/ConfirmActionButton";
import { arsipkanPaket } from "@/actions/question-archive";

// Pembuatan soal AI bisa memakan waktu beberapa detik
export const maxDuration = 60;

export default async function DaftarSoalPage({
  params,
  searchParams,
}: {
  params: Promise<{ subjectId: string }>;
  searchParams: Promise<{
    classId?: string;
    type?: string;
    q?: string;
    qType?: string;
    page?: string;
    arsip?: string;
  }>;
}) {
  const session = await auth();
  if (!session || session.user.role !== "GURU") redirect("/login");

  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;

  const subjectId = resolvedParams.subjectId;
  const classIdParam = resolvedSearchParams.classId ?? "";
  const typeId = resolvedSearchParams.type ?? "";

  const searchQuery = resolvedSearchParams.q ?? "";
  const filterType = resolvedSearchParams.qType ?? "";

  const showArchive = resolvedSearchParams.arsip === "1";

  const currentPage = Number(resolvedSearchParams.page) || 1;
  const ITEMS_PER_PAGE = 10;
  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  const classIdsArray = classIdParam ? classIdParam.split(",") : [];

  const whereClause: Prisma.QuestionWhereInput = {
    subjectId: subjectId,
    examTypeId: typeId,
    archivedAt: showArchive ? { not: null } : null,
    classes: {
      some: {
        classId: { in: classIdsArray },
      },
    },
  };

  if (searchQuery) {
    whereClause.text = {
      contains: searchQuery,
      mode: "insensitive",
    };
  }

  if (filterType && filterType !== "ALL") {
    whereClause.type = filterType as QuestionType;
  }

  const [subject, examType, classesTarget] = await Promise.all([
    prisma.subject.findUnique({ where: { id: subjectId } }),
    typeId ? prisma.examType.findUnique({ where: { id: typeId } }) : null,
    classIdsArray.length > 0
      ? prisma.class.findMany({ where: { id: { in: classIdsArray } } })
      : null,
  ]);

  if (!subject || !examType || !classesTarget || classesTarget.length === 0)
    return <div>Data tidak valid.</div>;

  const classNamesString = classesTarget.map((c) => c.name).join(", ");

  // Total bobot dihitung dari SEMUA soal paket ini (tanpa filter pencarian/tipe).
  const paketWhere: Prisma.QuestionWhereInput = {
    subjectId,
    examTypeId: typeId,
    archivedAt: null,
    classes: { some: { classId: { in: classIdsArray } } },
  };

  const archivedWhere: Prisma.QuestionWhereInput = {
    ...paketWhere,
    archivedAt: { not: null },
  };

  const [questions, totalQuestions, paket, archivedCount] = await Promise.all([
    prisma.question.findMany({
      where: whereClause,
      skip: skip,
      take: ITEMS_PER_PAGE,
      orderBy: { createdAt: "desc" },
    }),
    prisma.question.count({
      where: whereClause,
    }),
    prisma.question.aggregate({
      where: paketWhere,
      _sum: { score: true },
      _count: { _all: true },
    }),
    prisma.question.count({ where: archivedWhere }),
  ]);

  const baseHref = `/guru/soal/${subjectId}?classId=${classIdParam}&type=${typeId}`;
  const totalPages = Math.ceil(totalQuestions / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-4">
          <Link
            href="/guru/soal"
            className="p-2 bg-gray-50 hover:bg-gray-100 rounded-xl text-gray-500 transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-gray-900">{subject.name}</h1>
            <div className="flex items-center gap-2 mt-1 text-sm font-medium">
              <span className="bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-md">
                Kelas {classNamesString}
              </span>
              <span className="text-gray-400">•</span>
              <span className="bg-teal-100 text-teal-700 px-2.5 py-0.5 rounded-md">
                {examType.name}
              </span>
            </div>
          </div>
        </div>

        {!showArchive && (
          <div className="flex flex-wrap items-center gap-3">
            <ExamSimulationModal
              questions={questions}
              subjectName={subject.name}
              examName={examType.name}
            />

            <ImportExcelWrapper
              subjectId={subjectId}
              classId={classIdParam}
              typeId={typeId}
              aiEnabled={getAiConfig() !== null}
            />

            <ExportWordButton
              questions={questions}
              subjectName={subject.name}
              className={classNamesString}
              examName={examType.name}
            />

            <Link
              href={`/guru/soal/${subjectId}/buat?classId=${classIdParam}&type=${typeId}`}
              className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors"
            >
              <PlusCircle size={18} /> Buat Soal
            </Link>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 text-sm font-bold">
          <Link
            href={`${baseHref}`}
            className={`px-4 py-1.5 rounded-lg ${!showArchive ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}
          >
            Soal Aktif
          </Link>
          <Link
            href={`${baseHref}&arsip=1`}
            className={`px-4 py-1.5 rounded-lg ${showArchive ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-50"}`}
          >
            Arsip ({archivedCount})
          </Link>
        </div>

        {!showArchive && (paket._count._all ?? 0) > 0 && (
          <ConfirmActionButton
            action={arsipkanPaket}
            fields={{ subjectId, typeId, classIds: classIdParam }}
            confirm={{
              title: "Arsipkan semua soal paket ini?",
              message:
                "Semua soal aktif milik Anda di paket ini dipindah ke arsip dan tidak ikut ujian BARU. Ujian yang sudah dibuat tetap memakai soalnya. Soal arsip bisa diambil lagi kapan saja.",
              confirmLabel: "Ya, arsipkan",
              tone: "warning",
            }}
            pendingText="Mengarsipkan..."
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl"
          >
            <Archive size={16} /> Arsipkan paket ini
          </ConfirmActionButton>
        )}
      </div>

      {showArchive ? (
        <ArchivedQuestionList
          questions={questions}
          subjectId={subjectId}
          typeId={typeId}
          classId={classIdParam}
        />
      ) : (
        <>
          <TotalBobotIndicator
            totalBobot={paket._sum.score ?? 0}
            jumlahSoal={paket._count._all}
          />

          <QuestionSearchFilter />

          <QuestionListTable
            questions={questions}
            subjectId={subjectId}
            classId={classIdParam}
            typeId={typeId}
            totalOnPage={questions.length}
          />
        </>
      )}
      <Pagination totalPages={totalPages} currentPage={currentPage} />
    </div>
  );
}
