import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/require-role";
import { redirect } from "next/navigation";
import TemplateManager, {
  type TemplateRow,
} from "@/components/layout/berita-acara/TemplateManager";
import DocFieldManager, { type DocFieldRow } from "@/components/layout/berita-acara/DocFieldManager";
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

  const fieldRows = await prisma.docField.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
  const fields: DocFieldRow[] = fieldRows.map((f) => ({
    id: f.id,
    key: f.key,
    label: f.label,
    kind: f.kind,
    options: Array.isArray(f.options) ? (f.options as string[]) : [],
    required: f.required,
  }));
  const usedKeys = rows
    .filter((r) => r.active)
    .flatMap((r) => (r.tags as unknown as TemplateTag[]).map((t) => t.name));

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
        <p className="mt-1 text-sm text-gray-500">Kelola template Word untuk daftar hadir dan berita acara.</p>
      </div>
      <DocFieldManager fields={fields} usedKeys={usedKeys} />
      <TemplateManager templates={templates} />
    </div>
  );
}
