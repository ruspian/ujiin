import type { MasterItem } from "@/types/common";
export interface TeacherData {
  id: string;
  name: string;
}

export interface SubjectData {
  id: string;
  name: string;
  teachers: TeacherData[];
  classes: MasterItem[];
  assignments?: {
    classId: string;
    className: string;
    teacherId: string;
    teacherName: string;
  }[];
}

export interface MapelClientProps {
  subjects: SubjectData[];
  teachers: TeacherData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  classes: MasterItem[];
  religions: MasterItem[];
}

export interface AddSubjectModalProps {
  teachers: TeacherData[];
  setIsModalOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  classes: MasterItem[];
  religions: MasterItem[];
}

export interface EditSubjectModalProps {
  subjectData: {
    id: string;
    name: string;
    teachers: TeacherData[];
    classes: MasterItem[];
  };
  teachers: TeacherData[];
  setIsModalEditOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  classes: MasterItem[];
}

export interface DeleteSubjectModalProps {
  subjectData: MasterItem;
  setIsModalDeleteOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}
