-- Index untuk query yang paling sering: daftar jadwal siswa/monitoring (status + waktu)
-- dan penghitungan peserta per jadwal (examId + status).
CREATE INDEX IF NOT EXISTS "Exam_status_startTime_idx" ON "Exam"("status", "startTime");
CREATE INDEX IF NOT EXISTS "Exam_endTime_idx" ON "Exam"("endTime");
CREATE INDEX IF NOT EXISTS "Attempt_examId_status_idx" ON "Attempt"("examId", "status");
