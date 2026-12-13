import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { loadMonitoringSnapshot } from "@/lib/monitoring-snapshot";

// Selalu data terbaru; jangan pernah disimpan cache browser atau CDN.
const NO_STORE = { "Cache-Control": "no-store" } as const;

/**
 * Data Monitoring untuk polling di browser pengawas. Folder /api tidak melewati
 * proxy.ts, jadi login dan kepemilikan jadwal dicek di sini: hanya GURU yang
 * menjadi pengawas jadwal tersebut. Jadwal milik orang lain dijawab 404 (sama
 * dengan jadwal yang tidak ada) supaya keberadaannya tidak bocor.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "GURU") {
    return NextResponse.json(
      { error: "Tidak diizinkan" },
      { status: 401, headers: NO_STORE },
    );
  }

  const { id } = await params;
  const snapshot = await loadMonitoringSnapshot(id, session.user.id);
  if (!snapshot) {
    return NextResponse.json(
      { error: "Jadwal tidak ditemukan" },
      { status: 404, headers: NO_STORE },
    );
  }
  return NextResponse.json(snapshot.live, { headers: NO_STORE });
}
