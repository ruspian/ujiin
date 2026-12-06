import { AcademicYearData } from "./academic";
import { ClassData } from "./class";
import { Question as PrismaQuestion } from "@prisma/client";

export type MasterItem = {
  id: string;
  name: string;
}

export type ExamData = {
  id: string;
  title: string;
  subject: { id: string; name: string };
  examType: { id: string; code: string; name: string };
  academicYear: { id: string; name: string };
  classes: MasterItem[];
  startTime: Date;
  endTime: Date;
  duration: number;
  randomizeQuestions: boolean;
  shuffleOptions: boolean;
  showResult: boolean;
  status: "DRAFT" | "PUBLISHED" | "COMPLETED";
  _count: { questions: number; attempts: number };
  token?: string | null;
  supervisor: { id: string; name: string } | null;
}

export type JadwalUjianClientProps = {
  exams: ExamData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  subjects: MasterItem[];
  examTypes: (MasterItem & { code: string })[];
  classes: MasterItem[];
  academicYears: MasterItem[];
  // filter aktif dari URL (tahun: id tahun ajaran atau "semua")
  filters?: { tahun: string; kelas: string; status: string };
}

export type AddJadwalModalProps = {
  setIsModalOpen: (val: boolean) => void;
  subjects: MasterItem[];
  examTypes: MasterItem[];
  classes: MasterItem[];
  academicYears: MasterItem[];
}

export type EditJadwalModalProps = {
  itemData: ExamData;
  setIsModalEditOpen: (val: boolean) => void;
  subjects: MasterItem[];
  examTypes: MasterItem[];
  classes: MasterItem[];
  academicYears: MasterItem[];
}

export type DeleteJadwalModalProps = {
  itemData: { id: string; title: string };
  setIsModalDeleteOpen: (val: boolean) => void;
}

export type Question = {
  id: string;
  text: string;
  author: { name: string };
  class: { name: string };
}

export type ExamInitialData = {
  id: string;
  title: string;
  subjectId: string;
  examTypeId: string;
  academicYearId: string;
  startTime: Date;
  endTime: Date;
  duration: number;
  randomizeQuestions: boolean;
  shuffleOptions: boolean;
  showResult: boolean;
  status: "DRAFT" | "PUBLISHED" | "COMPLETED";
  classes: { id: string }[];
  questions: { id: string }[];
  supervisorId?: string | null;
}

export type JadwalFormProps = {
  subjects: (MasterItem & { shortName?: string | null })[];
  // examTypes membawa kode (ASAS, PTS, ...) untuk judul otomatis
  classes: ClassData[];
  examTypes: (MasterItem & { code?: string })[];
  academicYears: AcademicYearData[];
  initialData?: ExamInitialData;
}
export type OptionMC = {
  id: string;
  text: string;
}

export type OptionMatching = {
  left: string[];
  right: string[];
}

export type ExamSimulationModalProps = {
  questions: PrismaQuestion[];
  subjectName: string;
  examName: string;
}
