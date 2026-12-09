"use client";

import type { MouseEvent, ReactNode } from "react";
import SubmitButton from "@/components/ui/SubmitButton";
import { useConfirm } from "@/hooks/useConfirm";
import type { ConfirmOptions } from "@/components/ui/ConfirmDialog";

type Props = {
  children: ReactNode;
  confirm: ConfirmOptions;
  className?: string;
  title?: string;
  pendingText?: string;
};

/** Tombol kirim form dengan dialog konfirmasi: form baru dikirim setelah pengguna setuju. */
export default function ConfirmSubmitButton({ confirm: options, children, ...button }: Props) {
  const { confirm, dialog } = useConfirm();

  const onClick = async (event: MouseEvent<HTMLButtonElement>) => {
    const form = event.currentTarget.form;
    event.preventDefault();
    if (await confirm(options)) form?.requestSubmit();
  };

  return (
    <>
      <SubmitButton {...button} onClick={onClick}>
        {children}
      </SubmitButton>
      {dialog}
    </>
  );
}
