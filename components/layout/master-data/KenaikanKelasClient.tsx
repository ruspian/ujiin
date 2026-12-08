"use client";

import { useKenaikanKelas } from "@/hooks/useKenaikanKelas";
import type { KenaikanKelasClientProps } from "@/types/kenaikan-kelas";
import ConfirmPromotionModal from "./kenaikan-kelas/ConfirmPromotionModal";
import PromotionConfigPanel from "./kenaikan-kelas/PromotionConfigPanel";
import StudentPicker from "./kenaikan-kelas/StudentPicker";

export default function KenaikanKelasClient(props: KenaikanKelasClientProps) {
  const kk = useKenaikanKelas(props);

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <PromotionConfigPanel
          classes={props.classes}
          classAsal={kk.classAsal}
          onClassAsalChange={kk.changeClassAsal}
          classTujuan={kk.classTujuan}
          onClassTujuanChange={kk.setClassTujuan}
          actionType={kk.actionType}
          onActionChange={kk.setActionType}
          isFinalLevel={kk.isFinalLevel}
          tujuanActiveCount={kk.tujuanActiveCount}
          selectedCount={kk.selectedIds.length}
          onSubmit={kk.openConfirm}
        />
        <StudentPicker
          hasClassAsal={Boolean(kk.classAsal)}
          availableCount={kk.availableStudents.length}
          students={kk.filteredStudents}
          selectedIds={kk.selectedIds}
          searchTerm={kk.searchTerm}
          onSearchChange={kk.setSearchTerm}
          onToggleAll={kk.toggleSelectAll}
          onToggleStudent={kk.toggleStudent}
        />
      </div>

      {kk.isConfirmOpen && (
        <ConfirmPromotionModal
          actionType={kk.actionType}
          selectedCount={kk.selectedIds.length}
          targetClassName={kk.targetClassName}
          isSubmitting={kk.isSubmitting}
          onCancel={kk.closeConfirm}
          onConfirm={kk.execute}
        />
      )}
    </>
  );
}
