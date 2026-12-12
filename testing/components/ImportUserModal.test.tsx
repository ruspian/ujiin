import { describe, test, expect, vi } from "vitest";
import { render, fireEvent, waitFor } from "@testing-library/react";
import ImportUserModal from "@/components/layout/pengguna/ImportUserModal";

const writeXlsxFile = vi.fn().mockResolvedValue(undefined);

vi.mock("write-excel-file", () => ({ default: (...args: unknown[]) => writeXlsxFile(...args) }));
vi.mock("@/actions/user", () => ({ importUsersBulk: vi.fn() }));
vi.mock("sonner", () => ({
  toast: { loading: vi.fn(() => "id"), success: vi.fn(), error: vi.fn() },
}));

describe("ImportUserModal - template Excel", () => {
  test("tombol unduh membuat Template_Import_Pengguna.xlsx dengan 4 kolom", async () => {
    const { getByText } = render(
      <ImportUserModal setIsModalOpen={vi.fn()} isSubmitting={false} setIsSubmitting={vi.fn()} />,
    );

    fireEvent.click(getByText("Download Template Excel"));

    await waitFor(() => expect(writeXlsxFile).toHaveBeenCalledTimes(1));
    const [rows, options] = writeXlsxFile.mock.calls[0];
    expect(options).toEqual({ fileName: "Template_Import_Pengguna.xlsx" });
    expect(rows[0].map((cell: { value: string }) => cell.value)).toEqual([
      "Nama Lengkap",
      "Username",
      "Password",
      "Peran",
    ]);
  });
});
