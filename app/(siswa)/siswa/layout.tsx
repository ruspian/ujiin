import SiswaNilaiLink from "@/components/layout/ujian/SiswaNilaiLink";

export default function SiswaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiswaNilaiLink />
      {children}
    </>
  );
}
