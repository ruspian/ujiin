import type { ClassItem, StudentItem } from "@/types/kenaikan-kelas";

export type PromotionAction = "NAIK_KELAS" | "LULUS";

/** Tingkat tertinggi (mis. kelas 3 / XII): siswanya tidak punya kelas tujuan, jadi aksinya Lulus. */
export const highestClassLevel = (classes: ClassItem[]): number =>
  classes.reduce((max, c) => Math.max(max, c.level), -Infinity);

export const defaultActionFor = (picked: ClassItem, highestLevel: number): PromotionAction =>
  picked.level === highestLevel ? "LULUS" : "NAIK_KELAS";

export const filterStudentsBySearch = (students: StudentItem[], term: string): StudentItem[] => {
  const needle = term.toLowerCase();
  return students.filter((s) => s.name.toLowerCase().includes(needle) || s.nisn.includes(term));
};

type PromotionCheck = {
  selectedCount: number;
  action: PromotionAction;
  classAsal: string;
  classTujuan: string;
};

/** Pesan kesalahan sebelum konfirmasi; null bila isian sudah benar. */
export const validatePromotion = ({
  selectedCount,
  action,
  classAsal,
  classTujuan,
}: PromotionCheck): string | null => {
  if (selectedCount === 0) return "Pilih minimal satu siswa untuk diproses!";
  if (action !== "NAIK_KELAS") return null;
  if (!classTujuan) return "Silakan tentukan kelas tujuan kenaikan!";
  if (classAsal === classTujuan) return "Kelas asal dan kelas tujuan tidak boleh sama!";
  return null;
};
