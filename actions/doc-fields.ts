"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireRole, ACCESS_DENIED } from "@/lib/require-role";
import {
  cleanOptions,
  keyFromLabel,
  validateFieldInput,
  type DocFieldKind,
} from "@/lib/doc-field-defs";

const KINDS = new Set<string>(["TEXT", "LONGTEXT", "NUMBER", "CHOICE", "YESNO"]);
const MAX_FIELDS = 40;
const PAGE = "/admin/berita-acara";

type FieldInput = {
  label: string;
  kind: DocFieldKind;
  options: string[];
  required: boolean;
};

const parseInput = (input: FieldInput) => {
  if (!KINDS.has(input.kind)) return { error: "Jenis kolom tidak dikenal." } as const;
  const label = String(input.label ?? "").trim().slice(0, 60);
  const options = cleanOptions(input.kind, Array.isArray(input.options) ? input.options : []);
  const error = validateFieldInput({ label, kind: input.kind, options });
  if (error) return { error } as const;
  return {
    data: { label, kind: input.kind, options, required: !!input.required },
  } as const;
};

export async function createDocField(input: FieldInput) {
  if (!(await requireRole("ADMIN"))) return { success: false, message: ACCESS_DENIED };
  const parsed = parseInput(input);
  if ("error" in parsed) return { success: false, message: parsed.error };

  try {
    const key = keyFromLabel(parsed.data.label);
    const [existing, count] = await Promise.all([
      prisma.docField.findUnique({ where: { key }, select: { id: true } }),
      prisma.docField.count(),
    ]);
    if (existing) return { success: false, message: `Kolom "${key}" sudah ada.` };
    if (count >= MAX_FIELDS) return { success: false, message: `Maksimal ${MAX_FIELDS} kolom.` };

    await prisma.docField.create({ data: { ...parsed.data, key, sortOrder: count } });
    revalidatePath(PAGE);
    return { success: true, message: `Kolom ditambahkan. Penandanya {{${key}}}.` };
  } catch (error) {
    console.error("CREATE_DOC_FIELD_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}

/** Penanda (key) tidak diubah supaya template yang sudah memakainya tetap jalan. */
export async function updateDocField(id: string, input: FieldInput) {
  if (!(await requireRole("ADMIN"))) return { success: false, message: ACCESS_DENIED };
  const parsed = parseInput(input);
  if ("error" in parsed) return { success: false, message: parsed.error };

  try {
    await prisma.docField.update({ where: { id }, data: parsed.data });
    revalidatePath(PAGE);
    return { success: true, message: "Kolom diperbarui." };
  } catch (error) {
    console.error("UPDATE_DOC_FIELD_ERROR:", error);
    return { success: false, message: "Kolom tidak ditemukan." };
  }
}

export async function deleteDocField(id: string) {
  if (!(await requireRole("ADMIN"))) return { success: false, message: ACCESS_DENIED };
  try {
    await prisma.docField.delete({ where: { id } });
    revalidatePath(PAGE);
    return { success: true, message: "Kolom dihapus." };
  } catch (error) {
    console.error("DELETE_DOC_FIELD_ERROR:", error);
    return { success: false, message: "Kolom tidak ditemukan." };
  }
}

/** Tukar urutan dengan kolom di atas/bawahnya. */
export async function moveDocField(id: string, direction: "up" | "down") {
  if (!(await requireRole("ADMIN"))) return { success: false, message: ACCESS_DENIED };
  try {
    const all = await prisma.docField.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true },
    });
    const from = all.findIndex((f) => f.id === id);
    const to = direction === "up" ? from - 1 : from + 1;
    if (from < 0 || to < 0 || to >= all.length) return { success: true, message: "" };

    const ids = all.map((f) => f.id);
    [ids[from], ids[to]] = [ids[to], ids[from]];
    // urutan ditulis ulang utuh agar tidak ada sortOrder kembar
    await prisma.$transaction(
      ids.map((fieldId, index) =>
        prisma.docField.update({ where: { id: fieldId }, data: { sortOrder: index } }),
      ),
    );
    revalidatePath(PAGE);
    return { success: true, message: "" };
  } catch (error) {
    console.error("MOVE_DOC_FIELD_ERROR:", error);
    return { success: false, message: "Terjadi kesalahan server!" };
  }
}
