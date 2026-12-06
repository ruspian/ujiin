-- Postgres tidak membuat index otomatis untuk foreign key.
CREATE INDEX IF NOT EXISTS "Account_userId_idx" ON "Account"("userId");
CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId");
CREATE INDEX IF NOT EXISTS "Student_classId_idx" ON "Student"("classId");
CREATE INDEX IF NOT EXISTS "Student_religionId_idx" ON "Student"("religionId");
CREATE INDEX IF NOT EXISTS "Subject_religionId_idx" ON "Subject"("religionId");
CREATE INDEX IF NOT EXISTS "SubjectAssignment_teacherId_idx" ON "SubjectAssignment"("teacherId");
CREATE INDEX IF NOT EXISTS "SubjectAssignment_classId_idx" ON "SubjectAssignment"("classId");
CREATE INDEX IF NOT EXISTS "Question_subjectId_idx" ON "Question"("subjectId");
CREATE INDEX IF NOT EXISTS "Question_authorId_idx" ON "Question"("authorId");
CREATE INDEX IF NOT EXISTS "Question_examTypeId_idx" ON "Question"("examTypeId");
CREATE INDEX IF NOT EXISTS "QuestionToClass_classId_idx" ON "QuestionToClass"("classId");
CREATE INDEX IF NOT EXISTS "Exam_subjectId_idx" ON "Exam"("subjectId");
CREATE INDEX IF NOT EXISTS "Exam_authorId_idx" ON "Exam"("authorId");
CREATE INDEX IF NOT EXISTS "Exam_supervisorId_idx" ON "Exam"("supervisorId");
CREATE INDEX IF NOT EXISTS "Exam_academicYearId_idx" ON "Exam"("academicYearId");
CREATE INDEX IF NOT EXISTS "Exam_examTypeId_idx" ON "Exam"("examTypeId");
CREATE INDEX IF NOT EXISTS "Attempt_examId_idx" ON "Attempt"("examId");
