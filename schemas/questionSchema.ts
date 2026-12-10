import { z } from "zod";

const questionTypeEnum = z.enum([
  "MULTIPLE_CHOICE",
  "MULTIPLE_CHOICE_COMPLEX",
  "MATCHING",
  "ESSAY",
  "TRUE_FALSE",
]);

const hasDuplicates = (values: unknown): boolean =>
  Array.isArray(values) &&
  new Set(values.map((v) => String(v).trim().toLowerCase())).size !==
    values.length;

export const questionSchema = z
  .object({
    subjectId: z.string().min(1, { message: "Mata pelajaran wajib dipilih!" }),

    classIds: z
      .array(z.string())
      .min(1, { message: "Pilih minimal satu kelas!" }),

    typeId: z.string().min(1, { message: "Kategori ujian wajib dipilih!" }),
    type: questionTypeEnum,
    text: z
      .string()
      .min(3, { message: "Teks soal terlalu pendek, minimal 3 karakter!" }),
    score: z.coerce.number().min(1, { message: "Bobot nilai minimal 1!" }),

    options: z.any(),

    correctAnswer: z.string().min(1, { message: "Kunci jawaban wajib diisi!" }),
  })
  .superRefine((data, ctx) => {
    // Menjodohkan memakai teks sebagai kunci: premis/jawaban kembar membuat penilaian salah.
    if (data.type !== "MATCHING") return;
    const { left, right } = (data.options ?? {}) as {
      left?: unknown;
      right?: unknown;
    };
    if (hasDuplicates(left) || hasDuplicates(right)) {
      ctx.addIssue({
        code: "custom",
        path: ["options"],
        message:
          "Premis dan jawaban menjodohkan tidak boleh ada yang sama persis.",
      });
    }
  });

export type QuestionFormValues = z.infer<typeof questionSchema>;
