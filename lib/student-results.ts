/** Satu baris tabel "Nilai Saya". Hanya berisi data siswa yang sedang login. */
export type StudentResultRow = {
  examId: string;
  subject: string;
  examType: string;
  isMakeup: boolean;
  date: Date;
  score: number;
};

type AttemptWithExam = {
  score: number | null;
  status: string;
  exam: {
    id: string;
    parentExamId: string | null;
    startTime: Date;
    resultsReleasedAt: Date | null;
    subject: { name: string };
    examType: { name: string };
  };
};

/**
 * Nilai yang boleh dilihat siswa: ujian sudah selesai dikerjakan, nilainya ada,
 * dan guru sudah membagikannya. Terbaru di atas.
 */
export const releasedResultRows = (attempts: AttemptWithExam[]): StudentResultRow[] =>
  attempts
    .filter((a) => a.status === "SUBMITTED" && a.score !== null && a.exam.resultsReleasedAt)
    .map((a) => ({
      examId: a.exam.id,
      subject: a.exam.subject.name,
      examType: a.exam.examType.name,
      isMakeup: a.exam.parentExamId !== null,
      date: a.exam.startTime,
      score: Math.round(a.score as number),
    }))
    .sort((x, y) => y.date.getTime() - x.date.getTime());
