"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { batalkanKenaikanKelas, prosesKenaikanKelas } from "@/actions/kenaikan-kelas";
import {
  defaultActionFor,
  filterStudentsBySearch,
  highestClassLevel,
  validatePromotion,
  type PromotionAction,
} from "@/lib/kenaikan-kelas-form";
import type { KenaikanKelasClientProps } from "@/types/kenaikan-kelas";

/** State dan aksi halaman kenaikan kelas / kelulusan. */
export const useKenaikanKelas = ({ classes, allStudents }: KenaikanKelasClientProps) => {
  const router = useRouter();
  const [classAsal, setClassAsal] = useState("");
  const [classTujuan, setClassTujuan] = useState("");
  const [actionType, setActionType] = useState<PromotionAction>("NAIK_KELAS");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const availableStudents = allStudents.filter((s) => s.classId === classAsal);
  const filteredStudents = filterStudentsBySearch(availableStudents, searchTerm);

  const highestLevel = highestClassLevel(classes);
  const asalClass = classes.find((c) => c.id === classAsal);
  const isFinalLevel = !!asalClass && asalClass.level === highestLevel;
  const targetClassName = classes.find((c) => c.id === classTujuan)?.name;
  const tujuanActiveCount = classTujuan
    ? allStudents.filter((s) => s.classId === classTujuan).length
    : 0;

  const changeClassAsal = (event: ChangeEvent<HTMLSelectElement>) => {
    const id = event.target.value;
    setClassAsal(id);
    setSelectedIds([]);
    setSearchTerm("");
    setClassTujuan("");
    const picked = classes.find((c) => c.id === id);
    if (picked) setActionType(defaultActionFor(picked, highestLevel));
  };

  const toggleSelectAll = () =>
    setSelectedIds(
      selectedIds.length === filteredStudents.length ? [] : filteredStudents.map((s) => s.id),
    );

  const toggleStudent = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  const openConfirm = () => {
    const error = validatePromotion({
      selectedCount: selectedIds.length,
      action: actionType,
      classAsal,
      classTujuan,
    });
    if (error) {
      toast.error(error);
      return;
    }
    setIsConfirmOpen(true);
  };

  const closeConfirm = () => setIsConfirmOpen(false);

  const execute = async () => {
    try {
      flushSync(() => setIsSubmitting(true));
      const result = await prosesKenaikanKelas(
        selectedIds,
        actionType,
        actionType === "NAIK_KELAS" ? classTujuan : undefined,
        classAsal,
      );
      if (!result.success) throw new Error(result.message);

      const processedIds = selectedIds;
      const asalId = classAsal;
      const tujuanId = actionType === "NAIK_KELAS" ? classTujuan : undefined;
      const action = actionType;
      toast.success(result.message, {
        duration: 30_000,
        action: {
          label: "Batalkan",
          onClick: async () => {
            const undo = await batalkanKenaikanKelas(processedIds, action, asalId, tujuanId);
            if (undo.success) toast.success(undo.message);
            else toast.error(undo.message);
            router.refresh();
          },
        },
      });
      setSelectedIds([]);
      setClassAsal("");
      setClassTujuan("");
      setIsConfirmOpen(false);
      // ambil ulang daftar siswa aktif agar yang sudah diproses tidak muncul lagi
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Terjadi kesalahan!");
      setIsConfirmOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    classAsal,
    classTujuan,
    setClassTujuan,
    actionType,
    setActionType,
    selectedIds,
    searchTerm,
    setSearchTerm,
    isSubmitting,
    isConfirmOpen,
    availableStudents,
    filteredStudents,
    isFinalLevel,
    targetClassName,
    tujuanActiveCount,
    changeClassAsal,
    toggleSelectAll,
    toggleStudent,
    openConfirm,
    closeConfirm,
    execute,
  };
};
