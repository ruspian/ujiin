-- CreateEnum
CREATE TYPE "DocTemplateType" AS ENUM ('ABSENSI', 'BERITA_ACARA');

-- AlterTable
ALTER TABLE "Exam" ADD COLUMN "attendanceCode" TEXT;

-- CreateTable
CREATE TABLE "DocTemplate" (
    "id" TEXT NOT NULL,
    "type" "DocTemplateType" NOT NULL,
    "name" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "data" BYTEA NOT NULL,
    "tags" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attendance" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "signedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BeritaAcara" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "filledBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BeritaAcara_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Exam_attendanceCode_key" ON "Exam"("attendanceCode");

-- CreateIndex
CREATE INDEX "DocTemplate_type_idx" ON "DocTemplate"("type");

-- CreateIndex
CREATE INDEX "Attendance_examId_idx" ON "Attendance"("examId");

-- CreateIndex
CREATE INDEX "Attendance_studentId_idx" ON "Attendance"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "Attendance_examId_studentId_key" ON "Attendance"("examId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX "BeritaAcara_examId_key" ON "BeritaAcara"("examId");

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BeritaAcara" ADD CONSTRAINT "BeritaAcara_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;
