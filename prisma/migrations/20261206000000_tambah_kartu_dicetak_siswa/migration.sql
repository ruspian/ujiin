-- Penanda kartu ujian sudah dicetak: cetak ulang satu kelas tidak lagi mereset password lama
ALTER TABLE "Student" ADD COLUMN "cardPrintedAt" TIMESTAMP(3);

-- Siswa yang sudah punya password dianggap sudah dicetak (kartu lama masih berlaku)
UPDATE "Student" SET "cardPrintedAt" = NOW() WHERE "password" IS NOT NULL;
