export type ClassData = {
  id: string;
  name: string;
  level: number;
  studentCount?: number;
}

export type KelasClientProps = {
  classes: ClassData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export type EditClassModalProps = {
  classData: { id: string; name: string; level: number };
  setIsModalEditOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type AddClassModalProps = {
  setIsModalOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type DeleteKelasModalProps = {
  data: { id: string; name: string | null };
  setIsModalDeleteOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
  name: string;
}
