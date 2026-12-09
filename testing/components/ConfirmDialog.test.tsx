import { describe, test, expect, vi } from "vitest";
import { render, fireEvent, screen, waitFor } from "@testing-library/react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { useConfirm } from "@/hooks/useConfirm";

const Harness = ({ onResult }: { onResult: (ok: boolean) => void }) => {
  const { confirm, dialog } = useConfirm();
  return (
    <>
      <button onClick={async () => onResult(await confirm({ title: "Hapus?", message: "Yakin", confirmLabel: "Ya hapus" }))}>
        buka
      </button>
      {dialog}
    </>
  );
};

describe("ConfirmDialog", () => {
  test("tidak tampil saat tertutup", () => {
    render(<ConfirmDialog open={false} title="X" onConfirm={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  test("tombol konfirmasi dan batal memanggil callback", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="Judul" message="Pesan" confirmLabel="Oke" onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByText("Pesan")).toBeTruthy();
    fireEvent.click(screen.getByText("Oke"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  test("Escape membatalkan", () => {
    const onCancel = vi.fn();
    render(<ConfirmDialog open title="J" onConfirm={vi.fn()} onCancel={onCancel} />);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
  });
});

describe("useConfirm", () => {
  test("resolve true saat disetujui", async () => {
    const onResult = vi.fn();
    render(<Harness onResult={onResult} />);
    fireEvent.click(screen.getByText("buka"));
    fireEvent.click(await screen.findByText("Ya hapus"));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  test("resolve false saat dibatalkan", async () => {
    const onResult = vi.fn();
    render(<Harness onResult={onResult} />);
    fireEvent.click(screen.getByText("buka"));
    fireEvent.click(await screen.findByText("Batal"));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
  });
});
