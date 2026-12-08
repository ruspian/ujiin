import type { MasterItem } from "@/types/common";
import { ReligionData as PrismaReligion } from "@/prisma/client";

export interface ReligionData {
  id: string;
  name: string;
}

export interface AgamaClientProps {
  religions: ReligionData[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export interface AddAgamaModalProps {
  setIsModalOpen: (val: boolean) => void;
}

export interface EditAgamaModalProps {
  itemData: MasterItem;
  setIsModalEditOpen: (val: boolean) => void;
}

export interface DeleteAgamaModalProps {
  itemData: PrismaReligion;
  setIsModalDeleteOpen: (open: boolean) => void;
  forceLoading?: boolean;
}
