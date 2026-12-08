export type StudentImportRow = {
  nisn: string;
  name: string;
  className: string;
  religion: string;
};

export type NewStudent = {
  nisn: string;
  name: string;
  classId: string;
  religionId: string | null;
};

type ImportLookups = {
  /** nama kelas (huruf kecil, tanpa spasi tepi) -> id */
  classMap: Map<string, string>;
  /** nama agama (huruf kecil, tanpa spasi tepi) -> id */
  religionMap: Map<string, string>;
  /** NISN yang sudah ada di database */
  existingNisn: Set<string>;
};

export const nameKey = (value: unknown): string => String(value).trim().toLowerCase();

/** Baris pertama data Excel berada di baris 2 (baris 1 = judul kolom). */
const FIRST_DATA_ROW = 2;

/**
 * Validasi baris Excel siswa. Baris bermasalah dilaporkan beserta nomor barisnya,
 * NISN ganda di dalam file yang sama juga ditolak.
 */
export const validateStudentRows = (
  rows: StudentImportRow[],
  { classMap, religionMap, existingNisn }: ImportLookups,
): { validStudents: NewStudent[]; errors: string[] } => {
  const seenNisn = new Set(existingNisn);
  const validStudents: NewStudent[] = [];
  const errors: string[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + FIRST_DATA_ROW;

    if (!row.nisn || !row.name || !row.className) {
      errors.push(`Baris ${rowNumber}: Data tidak lengkap`);
      return;
    }

    const nisn = String(row.nisn).trim();
    if (seenNisn.has(nisn)) {
      errors.push(`Baris ${rowNumber}: NISN ${nisn} sudah terdaftar`);
      return;
    }

    const classId = classMap.get(nameKey(row.className));
    if (!classId) {
      errors.push(`Baris ${rowNumber}: Kelas '${row.className}' tidak ditemukan`);
      return;
    }

    let religionId: string | null = null;
    if (row.religion) {
      const found = religionMap.get(nameKey(row.religion));
      if (!found) {
        errors.push(`Baris ${rowNumber}: Agama '${row.religion}' tidak terdaftar di sistem`);
        return;
      }
      religionId = found;
    }

    validStudents.push({ nisn, name: String(row.name).trim(), classId, religionId });
    seenNisn.add(nisn);
  });

  return { validStudents, errors };
};
