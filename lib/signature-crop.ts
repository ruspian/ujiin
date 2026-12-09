export type Bounds = { x: number; y: number; w: number; h: number };

/** Kotak terkecil yang memuat semua goresan (piksel tidak transparan); null bila kosong. */
export const inkBounds = (
  rgba: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  alphaThreshold = 8,
): Bounds | null => {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (rgba[(y * width + x) * 4 + 3] <= alphaThreshold) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
};

/** Perlebar kotak dengan sedikit ruang di sekitarnya, tetap di dalam kanvas. */
export const padBounds = (b: Bounds, width: number, height: number): Bounds => {
  const margin = Math.round(Math.max(b.w, b.h) * 0.04) + 2;
  const x = Math.max(0, b.x - margin);
  const y = Math.max(0, b.y - margin);
  return {
    x,
    y,
    w: Math.min(width, b.x + b.w + margin) - x,
    h: Math.min(height, b.y + b.h + margin) - y,
  };
};

/**
 * Ukuran berkas ekspor: coretan diskalakan sebesar mungkin di dalam kotak maksimum
 * dengan rasio asli (diperbesar paling banyak `maxUpscale` kali agar tidak pecah).
 */
export const exportSize = (
  b: Pick<Bounds, "w" | "h">,
  maxWidth: number,
  maxHeight: number,
  maxUpscale = 3,
): { width: number; height: number } => {
  const scale = Math.min(maxWidth / b.w, maxHeight / b.h, maxUpscale);
  return {
    width: Math.max(1, Math.round(b.w * scale)),
    height: Math.max(1, Math.round(b.h * scale)),
  };
};
