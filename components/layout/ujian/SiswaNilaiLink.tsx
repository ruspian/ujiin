"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, GraduationCap } from "lucide-react";

/** Tautan melayang di pojok kanan atas: ke "Nilai Saya", atau kembali ke beranda siswa. */
export default function SiswaNilaiLink() {
  const onResults = usePathname() === "/siswa/nilai";

  return (
    <Link prefetch={false}
      href={onResults ? "/siswa" : "/siswa/nilai"}
      className="fixed right-3 top-3 z-20 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white/95 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm backdrop-blur hover:bg-gray-50"
    >
      {onResults ? <ArrowLeft size={16} /> : <GraduationCap size={16} />}
      {onResults ? "Kembali" : "Lihat nilai"}
    </Link>
  );
}
