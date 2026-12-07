"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  children: ReactNode;
  /** Teks saat proses berjalan; kosong = teks asli tetap tampil. */
  pendingText?: string;
};

/**
 * Tombol kirim untuk <form action={...}>: otomatis nonaktif + spinner selama
 * server action berjalan, jadi tidak bisa terklik dua kali.
 */
export default function SubmitButton({
  children,
  pendingText,
  className = "",
  disabled,
  ...rest
}: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      {...rest}
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className={`${className} disabled:cursor-wait disabled:opacity-60`}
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
  );
}
