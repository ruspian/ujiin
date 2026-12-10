import { z } from "zod";

/** Format "2025/2026": dua tahun berurutan, supaya tidak ada duplikat semu ("2025-2026", "2025/26"). */
const academicYearText = z
  .string()
  .trim()
  .regex(/^\d{4}\/\d{4}$/, "Format tahun ajaran harus seperti 2025/2026")
  .refine((v) => {
    const [from, to] = v.split("/").map(Number);
    return to === from + 1;
  }, "Tahun ajaran harus dua tahun berurutan, mis. 2025/2026");

export const AcademicYearSchema = z.object({
  year: academicYearText,
  semester: z.enum(["GANJIL", "GENAP"]),
});

export const UpdateAcademicYearSchema = z.object({
  id: z.string(),
  year: academicYearText,
  semester: z.enum(["GANJIL", "GENAP"]),
});
