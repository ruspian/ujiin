import { ReligionData } from "./religion";

export type StudentData = {
  id: string;
  nisn: string;
  name: string;
  password?: string | null;
  className: string;
  classId: string;
  religionId?: string | null;
  religionName?: string | null;
}

type ClassData = {
  id: string;
  name: string;
  level: number;
}

export type SiswaClientProps = {
  students: StudentData[];
  classes: ClassData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  religions: ReligionData[];
}

export type AddStudentModalProps = {
  classes: ClassData[];
  setIsModalOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  religions: ReligionData[];
}

export type EditStudentModalProps = {
  studentData: {
    id: string;
    nisn: string;
    name: string;
    classId: string;
    religionId?: string | null;
  };
  classes: ClassData[];
  setIsModalEditOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  religions: ReligionData[];
}

export type DeleteStudentModalProps = {
  studentData: { id: string; name: string };
  setIsModalDeleteOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type ImportStudentModalProps = {
  setIsModalImportOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type RawExcelRow = {
  nisn?: string | number;
  name?: string;
  className?: string;
  [key: string]: unknown;
}

type ManageSessionModalProps = {
  classes: ClassData[];
  setIsModalSessionOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type PrintStudentData = {
  name: string;
  nisn: string;
  className: string;
  password: string;
  session: string;
  room: string;
}
