import { ReligionData as PrismaReligion } from "@/prisma/client";

export type ReligionData = {
  id: string;
  name: string;
}

export type AgamaClientProps = {
  religions: ReligionData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export type AddAgamaModalProps = {
  setIsModalOpen: (val: boolean) => void;
}

export type EditAgamaModalProps = {
  itemData: { id: string; name: string };
  setIsModalEditOpen: (val: boolean) => void;
}

export type DeleteAgamaModalProps = {
  itemData: PrismaReligion;
  setIsModalDeleteOpen: (open: boolean) => void;
  forceLoading?: boolean;
}
