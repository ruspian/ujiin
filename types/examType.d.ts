export type ExamTypeData = {
  id: string;
  name: string;
  code: string;
  active?: boolean;
}

export type JenisUjianClientProps = {
  examTypes: ExamTypeData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export type AddJenisUjianModalProps = {
  setIsModalOpen: (val: boolean) => void;
}

export type EditJenisUjianModalProps = {
  itemData: { id: string; name: string; code: string };
  setIsModalEditOpen: (val: boolean) => void;
}

export type DeleteJenisUjianModalProps = {
  itemData: { id: string; name: string; code: string };
  setIsModalDeleteOpen: (val: boolean) => void;
}
