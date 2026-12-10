import { z } from "zod";

export const classSchema = z.object({
  level: z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, "Level kelas harus berupa angka (mis. 10)"),
  name: z.string().min(1).max(50, "Nama kelas tidak boleh kosong!"),
});

export const updateClassSchema = z.object({
  id: z.string(),
  level: z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, "Level kelas harus berupa angka (mis. 10)"),
  name: z.string().min(1).max(50, "Nama kelas tidak boleh kosong!"),
});
