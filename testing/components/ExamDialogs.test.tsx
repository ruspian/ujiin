import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  ConfirmSubmitModal,
  SubmittingOverlay,
  ViolationModal,
} from "@/components/layout/ruang-ujian/ExamDialogs";
import { MobileNavSheet } from "@/components/layout/ruang-ujian/MobileNavSheet";

describe("ViolationModal", () => {
  it("peringatan: tampilkan hitungan dan bisa dilanjutkan", () => {
    const onDismiss = vi.fn();
    render(
      <ViolationModal
        data={{ jenis: "Pindah tab", count: 2, isKicked: false }}
        max={5}
        onDismiss={onDismiss}
        onLeave={vi.fn()}
      />,
    );
    expect(screen.getByText(/Pelanggaran ke: 2 dari 5/)).toBeTruthy();
    expect(screen.getByText("Pindah tab")).toBeTruthy();
    fireEvent.click(screen.getByText(/Saya Mengerti/));
    expect(onDismiss).toHaveBeenCalled();
  });

  it("dikeluarkan: tombol kembali memanggil onLeave", () => {
    const onLeave = vi.fn();
    render(
      <ViolationModal
        data={{ jenis: "x", count: 5, isKicked: true }}
        max={5}
        onDismiss={vi.fn()}
        onLeave={onLeave}
      />,
    );
    expect(screen.getByText("Ujian Dibatalkan!")).toBeTruthy();
    fireEvent.click(screen.getByText("Kembali ke Dashboard"));
    expect(onLeave).toHaveBeenCalled();
  });
});

describe("ConfirmSubmitModal & SubmittingOverlay", () => {
  it("batal dan konfirmasi", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(<ConfirmSubmitModal onCancel={onCancel} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByText("Batal"));
    fireEvent.click(screen.getByText("Ya, Kumpulkan"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("pesan jaringan tidak stabil", () => {
    const { rerender } = render(<SubmittingOverlay unstable={false} />);
    expect(screen.getByText("Mohon tunggu sebentar.")).toBeTruthy();
    rerender(<SubmittingOverlay unstable />);
    expect(screen.getByText(/Jaringan sedang tidak stabil/)).toBeTruthy();
  });
});

describe("MobileNavSheet", () => {
  it("memilih nomor lalu menutup", () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <MobileNavSheet
        questions={[{ id: "a" }, { id: "b" }]}
        answers={{ a: "x" }}
        currentIndex={0}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByText("2"));
    expect(onSelect).toHaveBeenCalledWith(1);
    expect(onClose).toHaveBeenCalled();
  });
});
