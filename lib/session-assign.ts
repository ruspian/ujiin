export type SessionAssignment = { id: string; session: string };

/** Acak urutan siswa lalu bagi rata ke sesi 1..totalSessions secara bergiliran. */
export const assignRandomSessions = (
  studentIds: string[],
  totalSessions: number,
  random: () => number = Math.random,
): SessionAssignment[] =>
  [...studentIds]
    .sort(() => 0.5 - random())
    .map((id, index) => ({ id, session: `Sesi ${(index % totalSessions) + 1}` }));
