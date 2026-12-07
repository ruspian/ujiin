import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-role";
import { redirect } from "next/navigation";
import TemplateManager, {
  type TemplateRow,
} from "@/components/layout/TemplateManager";
import type { TemplateTag } from "@/lib/doc-template";

export default async function BeritaAcaraAdminPage() {
  if (!(await requireRole("ADMIN"))) redirect("/dashboard");

  // kolom data (berkas) sengaja tidak dimuat: hanya metadata untuk daftar
  const rows = await prisma.docTemplate.findMany({
    select: {
      id: true,
      type: true,
      name: true,
      fileName: true,
      tags: true,
      active: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const templates: TemplateRow[] = rows.map((r) => ({
    id: r.id,
    type: r.type,
    name: r.name,
    fileName: r.fileName,
    tags: r.tags as unknown as TemplateTag[],
    active: r.active,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Berita Acara & Absen</h1>
        <p className="mt-1 text-sm text-gray-500">
          Unggah template Word (.docx). Penanda seperti {"{{NAMA}}"} diisi
          otomatis dari data server saat pengawas membuat dokumen.
        </p>
      </div>
      <TemplateManager templates={templates} />
    </div>
  );
}
