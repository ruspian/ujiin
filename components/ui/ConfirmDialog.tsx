"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, HelpCircle, Trash2 } from "lucide-react";

export type ConfirmTone = "danger" | "warning" | "primary";

export type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
};

type Props = ConfirmOptions & {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

const TONES: Record<ConfirmTone, { icon: typeof Trash2; circle: string; button: string }> = {
  danger: {
    icon: Trash2,
    circle: "bg-red-100 text-red-600",
    button: "bg-red-600 hover:bg-red-700",
  },
  warning: {
    icon: AlertTriangle,
    circle: "bg-amber-100 text-amber-600",
    button: "bg-amber-600 hover:bg-amber-700",
  },
  primary: {
    icon: HelpCircle,
    circle: "bg-teal-100 text-teal-600",
    button: "bg-teal-600 hover:bg-teal-700",
  },
};

/** Dialog konfirmasi seragam pengganti window.confirm bawaan browser. */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Ya, lanjutkan",
  cancelLabel = "Batal",
  tone = "primary",
  onConfirm,
  onCancel,
}: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const { icon: Icon, circle, button } = TONES[tone];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={message ? "confirm-message" : undefined}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-in fade-in zoom-in-95 rounded-2xl bg-white p-6 text-center shadow-2xl ring-1 ring-gray-200 duration-200"
      >
        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${circle}`}>
          <Icon size={26} />
        </div>
        <h2 id="confirm-title" className="text-lg font-bold text-gray-900">
          {title}
        </h2>
        {message && (
          <p id="confirm-message" className="mt-2 text-sm leading-relaxed text-gray-500">
            {message}
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors ${button}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
