import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

import { ArrowLeft, PlusCircle } from "lucide-react";
import ImportExcelWrapper from "@/components/layout/soal/ImportExcelWrapper";
import { Prisma, QuestionType } from "@prisma/client";
import QuestionSearchFilter from "@/components/layout/soal/QuestionSearchFilter";
import Pagination from "@/components/layout/shared/Pagination";
import QuestionListTable from "@/components/layout/soal/QuestionListTable";
import ExamSimulationModal from "@/components/layout/soal/ExamSimulationModal";
import ExportWordButton from "@/components/layout/soal/ExportWordButton";
import TotalBobotIndicator from "@/components/layout/soal/TotalBobotIndicator";
import { getAiConfig } from "@/lib/ai-questions";
import AmbilSoalLamaModal from "@/components/layout/soal/AmbilSoalLamaModal";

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

  const currentPage = Number(resolvedSearchParams.page) || 1;
  const ITEMS_PER_PAGE = 10;
  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  const classIdsArray = classIdParam ? classIdParam.split(",") : [];

  const whereClause: Prisma.QuestionWhereInput = {
    subjectId: subjectId,
    examTypeId: typeId,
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

  // Jenis ujian lain (mis. ASAS 2025) yang berisi soal milik guru ini di mapel ini.
  const sourceGroups = await prisma.question.groupBy({
    by: ["examTypeId"],
    where: {
      subjectId,
      authorId: session.user.id,
      examTypeId: { not: typeId },
    },
    _count: { _all: true },
  });
  const sourceTypeIds = sourceGroups.flatMap((g) => (g.examTypeId ? [g.examTypeId] : []));
  const sourceTypes = sourceTypeIds.length
    ? await prisma.examType.findMany({
        where: { id: { in: sourceTypeIds } },
        select: { id: true, name: true },
        orderBy: { name: "desc" },
      })
    : [];
  const sources = sourceTypes.map((t) => ({
    id: t.id,
    name: t.name,
    count: sourceGroups.find((g) => g.examTypeId === t.id)?._count._all ?? 0,
  }));

  // Total bobot dihitung dari SEMUA soal paket ini (tanpa filter pencarian/tipe).
  const paketWhere: Prisma.QuestionWhereInput = {
    subjectId,
    examTypeId: typeId,
    classes: { some: { classId: { in: classIdsArray } } },
  };

  const [questions, totalQuestions, paket] = await Promise.all([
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
  ]);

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

        <div className="flex items-center gap-3">
          <ExamSimulationModal
            questions={questions}
            subjectName={subject.name}
            examName={examType.name}
          />

          <AmbilSoalLamaModal
            subjectId={subjectId}
            typeId={typeId}
            classId={classIdParam}
            sources={sources}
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
      </div>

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
      <Pagination totalPages={totalPages} currentPage={currentPage} />
    </div>
  );
}
