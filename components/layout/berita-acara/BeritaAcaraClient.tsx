"use client";

import { useBeritaAcara } from "@/hooks/useBeritaAcara";
import AttendanceSection from "./sections/AttendanceSection";
import DownloadSection from "./sections/DownloadSection";
import MinutesFormSection from "./sections/MinutesFormSection";
import SupervisorSection from "./sections/SupervisorSection";

export default function BeritaAcaraClient({ examId }: { examId: string }) {
  const ba = useBeritaAcara(examId);
  const isBusy = ba.busy !== null;

  return (
    <div className="space-y-6">
      {ba.dialog}
      {ba.form && (
        <SupervisorSection
          form={ba.form}
          values={ba.values}
          onValueChange={ba.setValue}
          replaced={ba.replaced}
          onReplacedChange={ba.toggleReplaced}
          signing={ba.signing}
          onSigningChange={ba.setSigning}
          onSignatureApplied={ba.applySignature}
          saving={ba.busy === "save"}
          disabled={isBusy}
          onSave={ba.save}
        />
      )}
      <AttendanceSection
        attendance={ba.attendance}
        form={ba.form}
        onRotateCode={ba.rotateCode}
        onMarkPresent={ba.markPresent}
        onRemove={ba.removeAttendance}
      />
      <MinutesFormSection
        form={ba.form}
        values={ba.values}
        onValueChange={ba.setValue}
        onValueReset={ba.resetValue}
        saving={ba.busy === "save"}
        disabled={isBusy}
        onSave={ba.save}
      />
      <DownloadSection form={ba.form} busy={ba.busy} onDownload={ba.downloadDocument} />
    </div>
  );
}
