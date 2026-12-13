"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { RuangUjianProps } from "@/types/ruang-ujian";
import FullscreenGuard from "@/components/layout/ujian/FullscreenGuard";
import NativeLockGate from "@/components/layout/ujian/NativeLockGate";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { useExamSync } from "@/hooks/useExamSync";
import { usePreloadQuestionImages } from "@/hooks/usePreloadQuestionImages";
import { useExamAnswers } from "@/hooks/ruang-ujian/useExamAnswers";
import { useExamHydration } from "@/hooks/ruang-ujian/useExamHydration";
import { useExamTimer } from "@/hooks/ruang-ujian/useExamTimer";
import { useOnlineStatus } from "@/hooks/ruang-ujian/useOnlineStatus";
import { useSessionGuards } from "@/hooks/ruang-ujian/useSessionGuards";
import { useSupervisorHeartbeat } from "@/hooks/ruang-ujian/useSupervisorHeartbeat";
import { useUnsentWorkGuard } from "@/hooks/ruang-ujian/useUnsentWorkGuard";
import {
  useNativeViolations,
  useViolationReporting,
} from "@/hooks/ruang-ujian/useViolationReporting";
import { MAX_VIOLATIONS } from "@/lib/exam-config";
import { DEFAULT_EXAM_TIMING } from "@/lib/exam-timing";
import { hasAnswer, sortQuestionsByType } from "@/lib/exam-room";
import { useExamStore } from "@/store/useExamStore";
import AnnouncementBanner from "./room/AnnouncementBanner";
import ExamFooterNav from "./room/ExamFooterNav";
import {
  ConfirmSubmitModal,
  SubmittingOverlay,
  ViolationModal,
  type ViolationInfo,
} from "./room/ExamOverlays";
import ExamTopBar from "./room/ExamTopBar";
import {
  DesktopQuestionNavigator,
  MobileQuestionNavigator,
} from "./room/QuestionNavigator";
import QuestionView from "./room/QuestionView";

type GuardProps = {
  children: React.ReactNode;
  attemptId?: string;
  onViolation?: (jenis: string) => void;
};

export default function RuangUjian({
  attemptId,
  examName,
  subjectName,
  questions,
  endTime,
  initialAnswers,
  initialSeq = 0,
  serverTime,
  letterByPosition = false,
  timing = DEFAULT_EXAM_TIMING,
}: RuangUjianProps) {
  const router = useRouter();
  const answers = useExamStore((s) => s.answers);
  const clearExam = useExamStore((s) => s.clearExam);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeLeftMatch, setActiveLeftMatch] = useState<string | null>(null);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [violationData, setViolationData] = useState<ViolationInfo | null>(null);

  const { isHydrated, isNative } = useExamHydration({ attemptId, initialAnswers, initialSeq });
  const isOnline = useOnlineStatus();
  useUnsentWorkGuard();

  // Mesin sinkronisasi semi daring: jawaban/pelanggaran/submit ditulis ke HP lebih dulu,
  // dikirim ke server di latar belakang, dan dicoba ulang otomatis.
  const sync = useExamSync({
    attemptId,
    enabled: isHydrated,
    onClosed: (reason) => {
      clearExam();
      router.replace(
        reason === "CHEATED" ? "/siswa?error=pelanggaran" : "/siswa?error=sudah_selesai",
      );
    },
    onSubmitted: () => {
      toast.success("Ujian berhasil dikumpulkan!");
      clearExam();
      router.push("/siswa");
    },
    onUnauthorized: () => {
      // jawaban tetap tersimpan di HP; setelah login ulang akan dikirim
      toast.error("Sesi login berakhir. Silakan login ulang.");
      router.replace("/login-siswa");
    },
    onViolation: (r) => setViolationData(r),
    timing,
  });
  const isSubmitting = sync.submitting;

  // Submit = "permintaan" yang ditulis ke HP lalu dikirim berulang sampai server menerima
  // (jaringan jelek tidak membuat siswa tertahan atau jawaban hilang).
  const executeSubmit = () => {
    setShowConfirmModal(false);
    sync.requestSubmit();
  };
  const submitRef = useRef(executeSubmit);
  useEffect(() => {
    submitRef.current = executeSubmit;
  });
  const submitNow = () => submitRef.current();

  const { reportWeb, reportNative } = useViolationReporting(sync.reportViolation);
  // semua proteksi sisi web (copy/paste, devtools, screenshot, pindah tab, dll.)
  useAntiCheat({ onViolation: reportWeb, enabled: !isSubmitting, watchFocus: !isNative });
  useNativeViolations(isNative, reportNative);
  useSessionGuards(attemptId);

  const { timeLeft, syncWithServer } = useExamTimer({
    endTime,
    serverTime,
    onExpire: submitNow,
  });
  const { announcement, dismissAnnouncement } = useSupervisorHeartbeat({
    attemptId,
    sync,
    heartbeatMs: timing.heartbeatMs,
    onServerClock: syncWithServer,
    onTimeUp: submitNow,
  });

  const sortedQuestions = useMemo(() => sortQuestionsByType(questions), [questions]);
  usePreloadQuestionImages(sortedQuestions, currentIndex, isHydrated);
  const answerActions = useExamAnswers(answers, sync);

  const goTo = (index: number) => {
    setCurrentIndex(index);
    setActiveLeftMatch(null);
  };

  const requestFinish = () => setShowConfirmModal(true);

  if (!isHydrated || !sortedQuestions.length) return null;

  const currentQuestion = sortedQuestions[currentIndex];
  const isUnstable = sync.connection === "unstable" || !isOnline;
  // Di APK: tidak pakai API fullscreen browser; ganti gerbang kunci layar + blokir notifikasi
  const Guard: React.ComponentType<GuardProps> = isNative ? NativeLockGate : FullscreenGuard;

  return (
    <Guard attemptId={attemptId} onViolation={reportWeb}>
      <div
        className="fixed inset-0 z-50 bg-gray-50 flex flex-col h-screen overflow-hidden select-none [&_textarea]:select-text"
        style={{ WebkitTouchCallout: "none" }}
      >
        {announcement && (
          <AnnouncementBanner announcement={announcement} onDismiss={dismissAnnouncement} />
        )}

        <ExamTopBar
          subjectName={subjectName}
          examName={examName}
          syncState={sync.syncState}
          isOnline={isOnline}
          connection={sync.connection}
          timeLeft={timeLeft}
          isSubmitting={isSubmitting}
          onFinish={requestFinish}
        />

        <div className="flex-1 flex overflow-hidden bg-gray-100/50">
          <div className="flex-1 flex flex-col bg-white overflow-hidden shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
            <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-12 custom-scrollbar">
              <QuestionView
                question={currentQuestion}
                number={currentIndex + 1}
                answers={answers}
                letterByPosition={letterByPosition}
                activeLeftMatch={activeLeftMatch}
                onActiveLeftMatchChange={setActiveLeftMatch}
                onSelectChoice={answerActions.selectChoice}
                onMatch={(questionId, left, right) => {
                  answerActions.selectMatch(questionId, left, right);
                  setActiveLeftMatch(null);
                }}
                onRemoveMatch={answerActions.removeMatch}
                onTypeEssay={answerActions.typeEssay}
                onEssayBlur={answerActions.flush}
                onOpenMobileNav={() => setShowMobileNav(true)}
              />
            </div>

            <ExamFooterNav
              isFirst={currentIndex === 0}
              isLast={currentIndex === sortedQuestions.length - 1}
              isSubmitting={isSubmitting}
              onPrev={() => goTo(currentIndex - 1)}
              onNext={() => goTo(currentIndex + 1)}
              onFinish={requestFinish}
            />
          </div>

          <DesktopQuestionNavigator
            questions={sortedQuestions}
            answers={answers}
            currentIndex={currentIndex}
            onGo={goTo}
          />
        </div>

        {showMobileNav && (
          <MobileQuestionNavigator
            questions={sortedQuestions}
            answers={answers}
            currentIndex={currentIndex}
            onGo={goTo}
            onClose={() => setShowMobileNav(false)}
          />
        )}

        {isSubmitting && <SubmittingOverlay isUnstable={isUnstable} isNative={isNative} />}

        {showConfirmModal && (
          <ConfirmSubmitModal
            unanswered={sortedQuestions.filter((q) => !hasAnswer(answers[q.id])).length}
            onCancel={() => setShowConfirmModal(false)}
            onConfirm={executeSubmit}
          />
        )}

        {violationData && (
          <ViolationModal
            violation={violationData}
            maxViolations={MAX_VIOLATIONS}
            onDismiss={() => setViolationData(null)}
            onLeave={() => router.push("/siswa?error=pelanggaran")}
          />
        )}
      </div>
    </Guard>
  );
}
