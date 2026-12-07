import { NextResponse } from "next/server";
import { readAppUpdateInfo } from "@/lib/app-update";

// Publik (tanpa login): hanya berisi nomor versi dan link unduhan.
export function GET() {
  return NextResponse.json(readAppUpdateInfo(), {
    headers: { "Cache-Control": "public, max-age=300" },
  });
}
