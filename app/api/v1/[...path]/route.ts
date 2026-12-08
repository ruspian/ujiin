import { fail, json, requireStaff } from "@/lib/api-v1";
import * as forms from "@/lib/api-v1-forms";
import { beranda } from "@/lib/api-v1-beranda";
import type { Ctx } from "@/lib/api-v1-handlers/context";
import { dashboard, me } from "@/lib/api-v1-handlers/dashboard";
import { monitoringDetail, monitoringList } from "@/lib/api-v1-handlers/monitoring";
import { soalList, soalSubjects } from "@/lib/api-v1-handlers/soal";
import { penilaianDetail, penilaianExams } from "@/lib/api-v1-handlers/penilaian";
import { adminList } from "@/lib/api-v1-handlers/admin";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path: segs } = await params;
  const q = new URL(req.url).searchParams;
  const head = segs[0];

  const adminOnly = head === "admin";
  const user = await requireStaff(...(adminOnly ? (["ADMIN"] as const) : []));
  if (!user) return fail("Belum login / akses ditolak.", 401);
  const ctx: Ctx = { user, segs, q };

  try {
    if (head === "me") return await me(ctx);
    if (head === "dashboard") return await dashboard(ctx);
    if (head === "beranda") return json(await beranda(ctx.user));
    if (head === "monitoring") {
      return segs[1] ? await monitoringDetail(ctx) : await monitoringList(ctx);
    }
    if (head === "soal") {
      return segs[1] ? await soalList(ctx) : await soalSubjects(ctx);
    }
    if (head === "options") return await forms.optionsList(user);
    if (head === "soal-form" && segs[1]) return await forms.soalForm(user, segs[1]);
    if (head === "soal-item" && segs[1]) return await forms.soalItem(user, segs[1]);
    if (head === "penilaian" && segs[1] === "attempt" && segs[2]) {
      return await forms.attemptDetail(user, segs[2]);
    }
    if (head === "penilaian") {
      return segs[1] ? await penilaianDetail(ctx) : await penilaianExams(ctx);
    }
    if (head === "admin") return await adminList(ctx);
    return fail("Endpoint tidak dikenal.", 404);
  } catch (error) {
    console.error("API_V1_ERROR:", head, error);
    return fail("Terjadi kesalahan pada server.", 500);
  }
}
