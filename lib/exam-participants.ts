/**
 * Peserta ujian. Jadwal biasa terbuka untuk semua siswa di kelasnya.
 * Jadwal susulan punya daftar peserta khusus: hanya siswa di daftar itu yang ikut.
 */
type ParticipantRef = { id: string };

export const isRestricted = (participants: ParticipantRef[]): boolean => participants.length > 0;

/** Syarat siswa boleh ikut: kelasnya terdaftar di jadwal, dan (bila ada daftar khusus) namanya ada di daftar. */
export const canTakeExam = (
  exam: { classes: ParticipantRef[]; participants: ParticipantRef[] },
  student: { id: string; classId: string },
): boolean =>
  exam.classes.some((c) => c.id === student.classId) &&
  (!isRestricted(exam.participants) || exam.participants.some((p) => p.id === student.id));

/** Saring daftar siswa ke peserta jadwal (tanpa daftar khusus: tidak disaring). */
export const onlyParticipants = <T extends ParticipantRef>(
  students: T[],
  participants: ParticipantRef[],
): T[] => {
  if (!isRestricted(participants)) return students;
  const allowed = new Set(participants.map((p) => p.id));
  return students.filter((s) => allowed.has(s.id));
};

/** Filter Prisma untuk query siswa: batasi ke daftar khusus bila ada. */
export const participantWhere = (participants: ParticipantRef[]) =>
  isRestricted(participants) ? { id: { in: participants.map((p) => p.id) } } : {};
