import type { Prisma } from "@prisma/client";

type RekapScope = { classId: string; yearId: string; subjectId: string };

// Siswa di rekap sebuah kelas: siswa aktif di kelas itu, ditambah siapa pun yang
// pernah mengerjakan ujian kelas itu pada tahun ajaran + mapel yang sama. Cabang
// kedua sengaja tanpa filter classId supaya siswa yang pindah kelas tetap tampil
// di rekap kelas lamanya dan nilainya tidak "hilang".
export const rekapStudentsWhere = ({
  classId,
  yearId,
  subjectId,
}: RekapScope): Prisma.StudentWhereInput => ({
  OR: [
    { classId, status: "ACTIVE" },
    {
      attempts: {
        some: {
          exam: {
            academicYearId: yearId,
            subjectId,
            classes: { some: { id: classId } },
          },
        },
      },
    },
  ],
});
