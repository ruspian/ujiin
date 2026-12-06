"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  CheckCircle2,
  Menu,
  Timer,
  Loader2,
  Wifi,
  WifiOff,
  Megaphone,
} from "lucide-react";
import { toast } from "sonner";

import { useRouter } from "next/navigation";
import {
  OptionMatching,
  OptionMC,
  RuangUjianProps,
} from "@/types/ruang-ujian";
import { useExamSync } from "@/hooks/useExamSync";
import FullscreenGuard from "./FullscreenGuard";
import NativeLockGate from "./NativeLockGate";
import { useAntiCheat } from "@/hooks/useAntiCheat";
import { isNativeApp } from "@/lib/native-app";
import { MAX_VIOLATIONS } from "@/lib/exam-config";
import { MobileNavSheet } from "./ruang-ujian/MobileNavSheet";
import {
  ConfirmSubmitModal,
  SubmittingOverlay,
  ViolationModal,
} from "./ruang-ujian/ExamDialogs";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useExamClock } from "@/hooks/useExamClock";
import { useExamHeartbeat } from "@/hooks/useExamHeartbeat";
import { useExamSessionGuard } from "@/hooks/useExamSessionGuard";
import { useNativeViolations } from "@/hooks/useNativeViolations";
import {
  formatTime,
  isAnswered,
  sortQuestionsByType,
  withAnswer,
  withMatch,
  withoutMatch,
} from "@/lib/exam-answers";
import { usePreloadQuestionImages } from "@/hooks/usePreloadQuestionImages";
import RichTextReadOnly from "./RichTextReadOnly";
import { useExamStore } from "@/store/useExamStore";

type GuardProps = {
  children: React.ReactNode;
  attemptId?: string;
  onViolation?: (jenis: string) => void;
}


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
}: RuangUjianProps) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);

  const { answers, initExam, clearExam } = useExamStore();
  const [isHydrated, setIsHydrated] = useState(false);
  const isOnline = useOnlineStatus();

  const [showMobileNav, setShowMobileNav] = useState(false);
  const [activeLeftMatch, setActiveLeftMatch] = useState<string | null>(null);
  const [isNative, setIsNative] = useState(false);
  // Pengumuman dari pengawas (tampil sebagai banner sampai ditutup siswa)
  const [announcement, setAnnouncement] = useState<{
    text: string;
    at: string;
  } | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [violationData, setViolationData] = useState<{
    jenis: string;
    count: number;
    isKicked: boolean;
  } | null>(null);
  const isProcessingViolation = useRef(false);

  // Mesin sinkronisasi semi daring: jawaban/pelanggaran/submit ditulis ke HP
  // lebih dulu, dikirim ke server di latar belakang, dan dicoba ulang otomatis.
  const sync = useExamSync({
    attemptId,
    enabled: isHydrated,
    onClosed: (reason) => {
      clearExam();
      router.replace(
        reason === "CHEATED"
          ? "/siswa?error=pelanggaran"
          : "/siswa?error=sudah_selesai",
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
  });
  const isSubmitting = sync.submitting;

  // inisialisasi zustand pas pertama render
  useEffect(() => {
    Promise.resolve().then(() => {
      initExam(attemptId, initialAnswers, initialSeq);
      setIsNative(isNativeApp());
      setIsHydrated(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Web: dibatasi 1 pelanggaran per 2 detik (1 kejadian sering memicu banyak event)
  const handlePelanggaran = (jenis: string) => {
    if (isProcessingViolation.current) return;
    isProcessingViolation.current = true;
    setTimeout(() => {
      isProcessingViolation.current = false;
    }, 2000);
    sync.reportViolation(jenis, "web");
  };

  // Pelanggaran dari aplikasi Android: TIDAK di-throttle (tiap kejadian
  // penting); antrean dikirim berurutan oleh mesin sinkronisasi.
  const handleNativeViolation = (jenis: string) => {
    sync.reportViolation(jenis, "android");
  };

  // semua proteksi sisi web (copy/paste, devtools, screenshot, pindah tab, dll.)
  useAntiCheat({
    onViolation: handlePelanggaran,
    enabled: !isSubmitting,
    watchFocus: !isNative,
  });

  useExamSessionGuard(attemptId, (reason) => {
    router.replace(
      reason === "CHEATED"
        ? "/siswa?error=pelanggaran"
        : "/siswa?error=sudah_selesai",
    );
  });

  useNativeViolations(isNative, handleNativeViolation);

  const handleSelesaiUjian = (isAutoSubmit = false) => {
    if (!isAutoSubmit) {
      setShowConfirmModal(true);
      return;
    }
    executeSubmit();
  };

  // Submit = "permintaan" yang ditulis ke HP lalu dikirim berulang sampai server
  // menerima (jaringan jelek tidak membuat siswa tertahan atau jawaban hilang).
  const executeSubmit = () => {
    setShowConfirmModal(false);
    sync.requestSubmit();
  };

  const { timeLeft, syncWithServer } = useExamClock({
    endTime,
    serverTime,
    onExpire: executeSubmit,
  });

  useExamHeartbeat(attemptId, {
    onContact: sync.noteContact,
    onClosed: (reason) =>
      router.replace(
        reason === "CHEATED"
          ? "/siswa?error=pelanggaran"
          : "/siswa?error=sudah_selesai",
      ),
    onUnauthorized: () => router.replace("/login-siswa"),
    onServerTime: syncWithServer,
    onExpire: executeSubmit,
    onAnnouncement: setAnnouncement,
    onFlush: () => void sync.flush(),
  });

  const handleNavigate = (indexAction: number | ((prev: number) => number)) => {
    setCurrentIndex(indexAction);
    setActiveLeftMatch(null);
  };

  const sortedQuestions = useMemo(
    () => sortQuestionsByType(questions),
    [questions],
  );

  const currentQuestion = sortedQuestions[currentIndex];
  usePreloadQuestionImages(sortedQuestions, currentIndex, isHydrated);
  const handleSelectAnswer = (
    questionId: string,
    value: string,
    isComplex: boolean = false,
  ) => {
    sync.saveAnswers(withAnswer(answers, questionId, value, isComplex));
  };

  const handleSelectMatch = (
    questionId: string,
    left: string,
    right: string,
  ) => {
    sync.saveAnswers(withMatch(answers, questionId, left, right));
    setActiveLeftMatch(null);
  };

  const removeMatch = (questionId: string, left: string) => {
    sync.saveAnswers(withoutMatch(answers, questionId, left));
  };

  if (!isHydrated || !sortedQuestions.length) return null;

  const isTimeCritical = timeLeft > 0 && timeLeft <= 300;
  // Di APK: tidak pakai API fullscreen browser; ganti gerbang kunci layar + blokir notifikasi
  const Guard: React.ComponentType<GuardProps> = isNative
    ? NativeLockGate
    : FullscreenGuard;

  return (
    <Guard attemptId={attemptId} onViolation={handlePelanggaran}>
      <div
        className="fixed inset-0 z-50 bg-gray-50 flex flex-col h-screen overflow-hidden select-none [&_textarea]:select-text"
        style={{ WebkitTouchCallout: "none" }}
      >
        {announcement && (
          <div
            role="alert"
            className="shrink-0 z-20 flex items-start gap-3 bg-amber-500 px-4 py-3 text-white shadow-md"
          >
            <Megaphone size={18} className="mt-0.5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold opacity-90">
                Pengumuman Pengawas
              </p>
              <p className="text-sm font-bold wrap-break-words">
                {announcement.text}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAnnouncement(null)}
              className="shrink-0 rounded-lg bg-white/20 px-3 py-1 text-xs font-bold hover:bg-white/30"
            >
              Tutup
            </button>
          </div>
        )}
        <div className="h-16 bg-white border-b border-gray-200 px-4 md:px-6 flex items-center justify-between shadow-sm shrink-0 z-10">
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex bg-blue-600 text-white p-2 rounded-lg">
              <LayoutGrid size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900 leading-none line-clamp-1">
                {subjectName}
              </h2>
              <p className="text-xs text-gray-500 mt-1 font-bold flex items-center gap-2">
                {examName}
                {sync.syncState === "saving" && (
                  <span className="text-blue-500 animate-pulse">
                    Menyimpan...
                  </span>
                )}
                {sync.syncState === "pending" && (
                  <span className="text-amber-600">
                    Tersimpan di HP · menunggu sinyal
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-colors shadow-sm ${
                !isOnline
                  ? "bg-red-100 text-red-600 border border-red-200 animate-pulse"
                  : sync.connection === "unstable"
                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                    : "bg-emerald-50 text-emerald-600 border border-emerald-100"
              }`}
              title={
                !isOnline
                  ? "Koneksi Terputus"
                  : sync.connection === "unstable"
                    ? "Jaringan tidak stabil"
                    : "Internet Stabil"
              }
            >
              {isOnline && sync.connection === "online" ? (
                <Wifi size={16} />
              ) : (
                <WifiOff size={16} />
              )}
              <span className="hidden sm:inline">
                {!isOnline
                  ? "Offline"
                  : sync.connection === "unstable"
                    ? "Tidak stabil"
                    : "Online"}
              </span>
            </div>

            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl font-bold font-mono transition-colors ${
                isTimeCritical
                  ? "bg-red-100 text-red-600 animate-pulse"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              <Timer
                size={18}
                className={isTimeCritical ? "text-red-500" : "text-gray-500"}
              />
              {timeLeft > 0 ? formatTime(timeLeft) : "WAKTU HABIS"}
            </div>

            <button
              onClick={() => handleSelesaiUjian(false)}
              disabled={isSubmitting || timeLeft <= 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs sm:text-sm hover:bg-emerald-700 transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <CheckCircle2 size={18} />
              )}
              <span className="hidden sm:inline">
                {isSubmitting ? "Mengumpulkan..." : "Selesai Ujian"}
              </span>
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden bg-gray-100/50">
          <div className="flex-1 flex flex-col bg-white overflow-hidden shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
            <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-12 custom-scrollbar">
              <div className="max-w-3xl mx-auto">
                <div className="flex justify-between items-center mb-6 sm:mb-8">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="px-3 py-1 bg-gray-900 text-white rounded-lg text-xs font-bold">
                      No. {currentIndex + 1}
                    </div>
                    <div className="px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-bold">
                      {currentQuestion.type === "MULTIPLE_CHOICE" &&
                        "Pilihan Ganda"}
                      {currentQuestion.type === "MULTIPLE_CHOICE_COMPLEX" &&
                        "Pilihan Ganda Kompleks"}
                      {currentQuestion.type === "MATCHING" && "Menjodohkan"}
                      {currentQuestion.type === "ESSAY" && "Uraian / Esai"}
                      {currentQuestion.type === "TRUE_FALSE" && "Benar / Salah"}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-gray-400 text-xs font-bold hidden sm:block">
                      Bobot:{" "}
                      <span className="text-blue-600">
                        {currentQuestion.score} Poin
                      </span>
                    </div>
                    <button
                      onClick={() => setShowMobileNav(true)}
                      className="p-2 bg-gray-100 rounded-lg text-gray-600 hover:bg-gray-200 lg:hidden"
                    >
                      <Menu size={18} />
                    </button>
                  </div>
                </div>

                <div className="mb-8 sm:text-lg w-full max-w-full overflow-x-auto whitespace-pre-wrap wrap-break-words">
                  <RichTextReadOnly
                    key={currentQuestion.id}
                    content={currentQuestion.text}
                  />
                </div>

                <div className="space-y-3 mb-10 animate-in slide-in-from-bottom-4 duration-500">
                  {(currentQuestion.type === "MULTIPLE_CHOICE" ||
                    currentQuestion.type === "MULTIPLE_CHOICE_COMPLEX") &&
                    (currentQuestion.options as OptionMC[]).map((opt, optIndex) => {
                      const isComplex =
                        currentQuestion.type === "MULTIPLE_CHOICE_COMPLEX";
                      const isSelected = isComplex
                        ? (
                            (answers[currentQuestion.id] as string[]) || []
                          ).includes(opt.id)
                        : answers[currentQuestion.id] === opt.id;

                      return (
                        <button
                          key={opt.id}
                          onClick={() =>
                            handleSelectAnswer(
                              currentQuestion.id,
                              opt.id,
                              isComplex,
                            )
                          }
                          className={`w-full flex items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border-2 transition-colors text-left ${
                            isSelected
                              ? "border-blue-600 bg-blue-50 shadow-sm"
                              : "border-gray-100 hover:border-blue-200"
                          }`}
                        >
                          <div
                            className={`w-8 h-8 sm:w-10 sm:h-10 shrink-0 flex items-center justify-center font-bold text-xs sm:text-sm border-2 ${
                              isComplex ? "rounded-md" : "rounded-full"
                            } ${
                              isSelected
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "border-gray-200 text-gray-400"
                            }`}
                          >
                            {letterByPosition
                              ? String.fromCharCode(65 + optIndex)
                              : opt.id}
                          </div>
                          <div className="flex-1 min-w-0 pointer-events-none mt-0.5 max-w-full overflow-x-auto whitespace-pre-wrap wrap-break-words">
                            <RichTextReadOnly
                              key={`${currentQuestion.id}-${opt.id}`}
                              content={opt.text}
                            />
                          </div>
                        </button>
                      );
                    })}

                  {currentQuestion.type === "MATCHING" &&
                    (() => {
                      const matchOpts =
                        currentQuestion.options as unknown as OptionMatching;
                      const currentMatches =
                        (answers[currentQuestion.id] as Record<
                          string,
                          string
                        >) || {};

                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 bg-gray-50 p-4 sm:p-6 rounded-2xl sm:rounded-2xl border border-gray-200">
                          <div className="space-y-2 sm:space-y-3">
                            <p className="text-xs font-bold text-gray-400 sm:mb-2">
                              1. Pilih Kiri
                            </p>
                            {matchOpts.left.map((l, i) => {
                              const isAnswered = !!currentMatches[l];
                              const isActive = activeLeftMatch === l;
                              return (
                                <div
                                  key={i}
                                  onClick={() =>
                                    !isAnswered &&
                                    setActiveLeftMatch(isActive ? null : l)
                                  }
                                  className={`p-3 sm:p-4 border-2 rounded-xl shadow-sm transition-[color,background-color,border-color,box-shadow] flex flex-col gap-2 text-left ${
                                    isActive
                                      ? "border-blue-600 bg-blue-50 ring-2 sm:ring-4 ring-blue-100 cursor-pointer"
                                      : isAnswered
                                        ? "border-emerald-500 bg-emerald-50 opacity-90"
                                        : "border-gray-200 bg-white hover:border-blue-300 cursor-pointer"
                                  }`}
                                >
                                  <div className="flex justify-between items-start gap-2">
                                    <div className="flex-1 min-w-0 text-xs sm:text-sm font-bold text-gray-700">
                                      <RichTextReadOnly content={l} />
                                    </div>
                                    {isAnswered && (
                                      <CheckCircle2
                                        size={16}
                                        className="text-emerald-500 shrink-0 mt-0.5"
                                      />
                                    )}
                                  </div>

                                  {isAnswered && (
                                    <div className="mt-2 pt-2 border-t border-emerald-200/50 flex flex-col gap-1.5">
                                      <div className="flex items-start gap-2 text-emerald-700 font-bold bg-emerald-100/50 p-2 rounded text-xs sm:text-xs">
                                        <span className="shrink-0 mt-0.5">
                                          ➔
                                        </span>
                                        <div className="flex-1 min-w-0 font-medium">
                                          <RichTextReadOnly
                                            content={currentMatches[l]}
                                          />
                                        </div>
                                      </div>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          removeMatch(currentQuestion.id, l);
                                        }}
                                        className="self-end p-1 bg-red-50 text-red-500 hover:bg-red-100 rounded-md transition-colors"
                                      >
                                        <X size={14} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          <div className="space-y-2 sm:space-y-3 mt-4 sm:mt-0">
                            <p className="text-xs font-bold text-gray-400 sm:mb-2">
                              2. Pasangkan Kanan
                            </p>
                            {matchOpts.right.map((r, i) => {
                              const isUsed =
                                Object.values(currentMatches).includes(r);
                              return (
                                <button
                                  key={i}
                                  disabled={isUsed}
                                  onClick={() => {
                                    if (!activeLeftMatch)
                                      return toast.warning(
                                        "Klik opsi Kiri dulu!",
                                      );
                                    handleSelectMatch(
                                      currentQuestion.id,
                                      activeLeftMatch,
                                      r,
                                    );
                                  }}
                                  className={`w-full p-3 sm:p-4 border-2 rounded-xl shadow-sm text-left flex items-center transition-[color,background-color,border-color,box-shadow] ${
                                    isUsed
                                      ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed opacity-50"
                                      : activeLeftMatch
                                        ? "bg-white border-blue-400 text-blue-600 hover:bg-blue-600 hover:text-white cursor-pointer animate-pulse"
                                        : "bg-white border-gray-200 text-gray-600"
                                  }`}
                                >
                                  <div className="flex-1 min-w-0 text-xs sm:text-sm font-bold pointer-events-none">
                                    <RichTextReadOnly content={r} />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                  {currentQuestion.type === "ESSAY" && (
                    <textarea
                      className="w-full p-4 sm:p-6 bg-gray-50 border-2 border-gray-100 rounded-2xl sm:rounded-2xl text-sm focus:bg-white focus:border-blue-500 transition-colors outline-none min-h-37.5 sm:min-h-50"
                      placeholder="Ketik jawaban Anda..."
                      onPaste={(e) => e.preventDefault()}
                      onDrop={(e) => e.preventDefault()}
                      spellCheck={false}
                      autoComplete="off"
                      autoCorrect="off"
                      onBlur={() => {
                        void sync.flush();
                      }}
                      onChange={(e) => {
                        const updatedAnswers = {
                          ...answers,
                          [currentQuestion.id]: e.target.value,
                        };
                        // esai: tunda kirim 1,5 detik setelah berhenti mengetik
                        sync.saveAnswers(updatedAnswers, 1500);
                      }}
                      value={(answers[currentQuestion.id] as string) || ""}
                    />
                  )}

                  {currentQuestion.type === "TRUE_FALSE" && (
                    <div className="grid grid-cols-2 gap-4">
                      {["BENAR", "SALAH"].map((opt) => {
                        const isSelected = answers[currentQuestion.id] === opt;
                        return (
                          <button
                            key={opt}
                            onClick={() =>
                              handleSelectAnswer(currentQuestion.id, opt)
                            }
                            className={`py-4 rounded-2xl border-2 font-bold text-lg transition-colors ${
                              isSelected
                                ? opt === "BENAR"
                                  ? "border-emerald-500 bg-emerald-50 text-emerald-700 shadow-md"
                                  : "border-red-500 bg-red-50 text-red-700 shadow-md"
                                : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-3 sm:p-4 border-t border-gray-200 bg-white flex justify-between items-center shrink-0 shadow-[0_-4px_20px_rgba(0,0,0,0.03)] z-10">
              <button
                disabled={currentIndex === 0}
                onClick={() => handleNavigate((prev) => prev - 1)}
                className="flex items-center gap-1 sm:gap-2 px-4 py-2.5 sm:px-6 sm:py-3 rounded-xl font-bold text-xs sm:text-sm text-gray-600 hover:bg-gray-100 disabled:opacity-20 transition-colors"
              >
                <ChevronLeft size={18} />{" "}
                <span className="hidden sm:inline">Soal Sebelumnya</span>
              </button>

              {currentIndex === sortedQuestions.length - 1 ? (
                <button
                  onClick={() => handleSelesaiUjian(false)}
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-6 py-2.5 sm:py-3 bg-emerald-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-emerald-200 hover:bg-emerald-700 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? "Memproses..." : "Selesai Ujian"}{" "}
                  <CheckCircle2 size={18} />
                </button>
              ) : (
                <button
                  onClick={() => handleNavigate((prev) => prev + 1)}
                  className="flex items-center gap-2 px-6 py-2.5 sm:py-3 bg-blue-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-blue-200 hover:bg-blue-700 transition-colors"
                >
                  Soal Berikutnya <ChevronRight size={18} />
                </button>
              )}
            </div>
          </div>

          <div className="w-80 bg-white border-l border-gray-200 p-6 hidden lg:flex flex-col h-full shrink-0 shadow-lg z-10">
            <h3 className="text-sm font-bold text-gray-900 tracking-tighter mb-6 flex items-center gap-2">
              <LayoutGrid size={18} className="text-blue-600" /> Daftar Soal
            </h3>

            <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-2 custom-scrollbar">
              {sortedQuestions.map((q, i) => {
                const answered = isAnswered(answers[q.id]);
                const isActive = currentIndex === i;

                return (
                  <button
                    key={q.id}
                    onClick={() => handleNavigate(i)}
                    className={`h-11 rounded-xl text-xs font-bold transition-colors flex items-center justify-center border-2 ${
                      isActive
                        ? "border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-200"
                        : answered
                          ? "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-100"
                          : "border-gray-100 text-gray-400 hover:border-gray-300 bg-gray-50"
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {showMobileNav && (
          <MobileNavSheet
            questions={sortedQuestions}
            answers={answers}
            currentIndex={currentIndex}
            onSelect={handleNavigate}
            onClose={() => setShowMobileNav(false)}
          />
        )}

        {isSubmitting && (
          <SubmittingOverlay unstable={sync.connection === "unstable" || !isOnline} />
        )}

        {showConfirmModal && (
          <ConfirmSubmitModal
            onCancel={() => setShowConfirmModal(false)}
            onConfirm={executeSubmit}
          />
        )}

        {violationData && (
          <ViolationModal
            data={violationData}
            max={MAX_VIOLATIONS}
            onDismiss={() => setViolationData(null)}
            onLeave={() => router.push("/siswa?error=pelanggaran")}
          />
        )}
      </div>
    </Guard>
  );
}
