import { verifikasiTokenUjian } from "@/actions/ujian";
import { getStudentIdFromSession } from "@/lib/getStudentAuth";
import { NextResponse } from "next/server";

/**
 * Endpoint KHUSUS uji beban: memulai ujian untuk siswa yang sudah login lewat
 * /api/login-test (cookie sesi dipakai ulang). Mati secara bawaan (404).
 * Aturan keamanan sama dengan /api/login-test: hanya aktifkan sementara di
 * mesin uji dengan ENABLE_LOGIN_TEST=true.
 */
export async function POST(req: Request) {
  if (process.env.ENABLE_LOGIN_TEST !== "true") {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const body = JSON.parse(await req.text());
    const { examId, token } = body ?? {};
    if (!examId) {
      return NextResponse.json(
        { success: false, message: "examId hilang!" },
        { status: 400 },
      );
    }

    const studentId = await getStudentIdFromSession();
    if (!studentId) {
      return NextResponse.json(
        { success: false, message: "Belum login." },
        { status: 401 },
      );
    }

    const result = await verifikasiTokenUjian(
      String(examId),
      studentId,
      String(token ?? ""),
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error("login-test/start error:", error);
    return NextResponse.json(
      { success: false, message: "Permintaan tidak valid." },
      { status: 400 },
    );
  }
}
