export type TeacherData = {
  id: string;
  name: string;
}

export type SubjectData = {
  id: string;
  name: string;
  teachers: TeacherData[];
  classes: { id: string; name: string }[];
  assignments?: {
    classId: string;
    className: string;
    teacherId: string;
    teacherName: string;
  }[];
}

export type MapelClientProps = {
  subjects: SubjectData[];
  teachers: TeacherData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  classes: { id: string; name: string }[];
  religions: { id: string; name: string }[];
}

export type AddSubjectModalProps = {
  teachers: TeacherData[];
  setIsModalOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  classes: { id: string; name: string }[];
  religions: { id: string; name: string }[];
}

export type EditSubjectModalProps = {
  subjectData: {
    id: string;
    name: string;
    teachers: TeacherData[];
    classes: { id: string; name: string }[];
  };
  teachers: TeacherData[];
  setIsModalEditOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  classes: { id: string; name: string }[];
}

export type DeleteSubjectModalProps = {
  subjectData: { id: string; name: string };
  setIsModalDeleteOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}
