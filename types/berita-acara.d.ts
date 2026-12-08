import type { getAttendanceState, getBeritaAcaraForm } from "@/actions/berita-acara";

export type AttendanceState = Extract<Awaited<ReturnType<typeof getAttendanceState>>, { success: true }>;
export type BeritaAcaraFormState = Extract<
  Awaited<ReturnType<typeof getBeritaAcaraForm>>,
  { success: true }
>;
export type DocumentFormat = "pdf" | "docx";
