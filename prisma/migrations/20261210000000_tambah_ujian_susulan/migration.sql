-- AlterTable
ALTER TABLE "Exam" ADD COLUMN "parentExamId" TEXT;

-- CreateTable
CREATE TABLE "_ExamParticipants" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ExamParticipants_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_ExamParticipants_B_index" ON "_ExamParticipants"("B");

-- CreateIndex
CREATE INDEX "Exam_parentExamId_idx" ON "Exam"("parentExamId");

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_parentExamId_fkey" FOREIGN KEY ("parentExamId") REFERENCES "Exam"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ExamParticipants" ADD CONSTRAINT "_ExamParticipants_A_fkey" FOREIGN KEY ("A") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ExamParticipants" ADD CONSTRAINT "_ExamParticipants_B_fkey" FOREIGN KEY ("B") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
