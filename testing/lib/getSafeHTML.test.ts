import { describe, it, expect } from "vitest";
import { getSafeHTML } from "@/lib/getSafeHTML";

describe("getSafeHTML", () => {
  it("membuang script dan handler", () => {
    const out = getSafeHTML('<p onclick="x()">a</p><script>alert(1)</script>');
    expect(out).not.toContain("script");
    expect(out).not.toContain("onclick");
  });

  it("mempertahankan gambar https", () => {
    const out = getSafeHTML('<img src="https://res.cloudinary.com/a/b.png" alt="x">');
    expect(out).toContain('src="https://res.cloudinary.com/a/b.png"');
  });

  it("membuang gambar http dan javascript:", () => {
    expect(getSafeHTML('<img src="http://x.com/a.png">')).not.toContain("x.com");
    expect(getSafeHTML('<img src="javascript:alert(1)">')).not.toContain("javascript");
  });

  it("mengizinkan data gambar raster, bukan svg", () => {
    expect(getSafeHTML('<img src="data:image/png;base64,AAAA">')).toContain("data:image/png");
    expect(getSafeHTML('<img src="data:image/svg+xml;base64,AAAA">')).not.toContain("svg");
  });

  it("mempertahankan style aman dan membuang yang berbahaya", () => {
    const out = getSafeHTML('<p style="text-align:center;position:fixed;top:0">a</p>');
    expect(out).toContain("text-align:center");
    expect(out).not.toContain("position");
    expect(out).not.toContain("top:0");
  });
});
