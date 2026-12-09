import { describe, expect, test } from "vitest";
import { exportSize, inkBounds, padBounds } from "@/lib/signature-crop";

const canvas = (w: number, h: number, ink: [number, number][]) => {
  const data = new Uint8ClampedArray(w * h * 4);
  for (const [x, y] of ink) data[(y * w + x) * 4 + 3] = 255;
  return data;
};

describe("inkBounds", () => {
  test("kanvas kosong = null", () => {
    expect(inkBounds(canvas(10, 10, []), 10, 10)).toBeNull();
  });
  test("kotak terkecil yang memuat goresan", () => {
    const data = canvas(20, 10, [[3, 2], [8, 6]]);
    expect(inkBounds(data, 20, 10)).toEqual({ x: 3, y: 2, w: 6, h: 5 });
  });
  test("piksel hampir transparan diabaikan", () => {
    const data = canvas(5, 5, [[2, 2]]);
    data[3] = 4; // alpha piksel (0,0) sangat rendah
    expect(inkBounds(data, 5, 5)).toEqual({ x: 2, y: 2, w: 1, h: 1 });
  });
});

describe("padBounds", () => {
  test("tidak keluar dari kanvas", () => {
    const p = padBounds({ x: 0, y: 0, w: 100, h: 40 }, 110, 50);
    expect(p.x).toBe(0);
    expect(p.y).toBe(0);
    expect(p.w).toBeLessThanOrEqual(110);
    expect(p.h).toBeLessThanOrEqual(50);
  });
});

describe("exportSize", () => {
  test("rasio dipertahankan dan masuk kotak maksimum", () => {
    const { width, height } = exportSize({ w: 600, h: 100 }, 480, 180);
    expect(width).toBe(480);
    expect(width / height).toBeCloseTo(6, 0);
  });
  test("coretan kecil diperbesar, dibatasi 3x", () => {
    expect(exportSize({ w: 50, h: 20 }, 480, 180)).toEqual({ width: 150, height: 60 });
  });
});
