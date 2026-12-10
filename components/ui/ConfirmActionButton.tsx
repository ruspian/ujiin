"use client";

import { useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useConfirm } from "@/hooks/useConfirm";
import type { ConfirmOptions } from "@/components/ui/ConfirmDialog";

type ActionResult = { success: boolean; message: string } | void;

type Props = {
  children: ReactNode;
  confirm: ConfirmOptions;
  action: (formData: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  className?: string;
  title?: string;
  pendingText?: string;
};

/** Tombol aksi server dengan dialog konfirmasi; hasil (gagal/berhasil) tampil sebagai toast. */
export default function ConfirmActionButton({
  children,
  confirm: options,
  action,
  fields,
  className,
  title,
  pendingText,
}: Props) {
  const { confirm, dialog } = useConfirm();
  const [pending, startTransition] = useTransition();

  const onClick = async () => {
    if (!(await confirm(options))) return;
    const formData = new FormData();
    for (const [key, value] of Object.entries(fields)) formData.set(key, value);
    startTransition(async () => {
      try {
        const result = await action(formData);
        if (result && !result.success) toast.error(result.message);
        else if (result) toast.success(result.message);
      } catch {
        toast.error("Gagal memproses. Coba lagi.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        title={title}
        aria-busy={pending}
        className={`${className ?? ""} disabled:cursor-wait disabled:opacity-60`}
      >
        {pending ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 size={14} className="animate-spin" />
            {pendingText ?? children}
          </span>
        ) : (
          children
        )}
      </button>
      {dialog}
    </>
  );
}
