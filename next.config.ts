import type { NextConfig } from "next";

// Header keamanan yang aman untuk semua halaman. CSP penuh sengaja belum
// dipasang: Next.js, Cloudinary, dan WebView Android perlu diuji dulu supaya
// ruang ujian tidak rusak. `frame-ancestors` saja sudah menutup clickjacking.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  experimental: {
    // upload template Word (maks. 3 MB) lewat server action
    serverActions: { bodySizeLimit: "4mb" },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
