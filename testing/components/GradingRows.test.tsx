import { describe, test, expect } from "vitest";
import { render } from "@testing-library/react";
import GradingRows, { type GradingRowView } from "@/components/layout/penilaian/GradingRows";

const rows: GradingRowView[] = [
  { id: "s1", name: "Ani", nisn: "001", attemptId: "a1", status: "SUBMITTED", score: 82.6 },
  { id: "s2", name: "Budi", nisn: "002", attemptId: "a2", status: "ONGOING", score: null },
  { id: "s3", name: "Cici", nisn: "003", attemptId: null, status: null, score: null },
];

const renderRows = () =>
  render(
    <table>
      <tbody>
        <GradingRows subjectId="sub" examId="ex" rows={rows} />
      </tbody>
    </table>,
  );

describe("GradingRows", () => {
  test("menampilkan status dan nilai yang dibulatkan", () => {
    const { getByText, getAllByText } = renderRows();
    expect(getByText("SELESAI")).toBeTruthy();
    expect(getByText("MENGERJAKAN")).toBeTruthy();
    expect(getByText("BELUM MULAI")).toBeTruthy();
    expect(getByText("83")).toBeTruthy();
    expect(getAllByText("-").length).toBe(2);
  });

  test("hanya siswa yang sudah submit punya tautan Lihat dan Koreksi", () => {
    const { container } = renderRows();
    const hrefs = Array.from(container.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/guru/penilaian/sub/ex/a1/view", "/guru/penilaian/sub/ex/a1"]);
    expect(container.querySelectorAll("button[disabled]").length).toBe(4);
  });
});
