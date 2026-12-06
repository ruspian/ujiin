export type AcademicYearData = {
  id: string;
  year: string;
  semester: "GANJIL" | "GENAP";
  active: boolean;
}

export type TahunAjaranClientProps = {
  academicYears: AcademicYearData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export type AddAcademicModalProps = {
  setIsModalOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type ActivateAcademicModalProps = {
  itemData: { id: string; year: string; semester: string };
  setIsModalActivateOpen: (val: boolean) => void;
}

export type EditAcademicModalProps = {
  itemData: { id: string; year: string; semester: "GANJIL" | "GENAP" };
  setIsModalEditOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}

export type DeleteAcademicModalProps = {
  itemData: { id: string; year: string; semester: string; active: boolean };
  setIsModalDeleteOpen: (val: boolean) => void;
  isSubmitting: boolean;
  setIsSubmitting: (val: boolean) => void;
}
