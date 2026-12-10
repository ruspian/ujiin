"use client";

import { useEffect } from "react";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("APP_ERROR:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
      <h1 className="text-xl font-semibold text-gray-900">Terjadi kendala</h1>
      <p className="mt-2 max-w-sm text-sm text-gray-600">
        Halaman gagal dimuat. Bisa karena sinyal terputus atau aplikasi baru saja diperbarui.
        Jawaban ujian yang sudah dikerjakan tetap tersimpan di perangkat ini.
      </p>
      <div className="mt-8 flex gap-3">
        <button
          onClick={() => retry()}
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Coba lagi
        </button>
        <button
          onClick={() => window.location.reload()}
          className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
        >
          Muat ulang halaman
        </button>
      </div>
      {error.digest && <p className="mt-6 text-xs text-gray-400">Kode: {error.digest}</p>}
    </div>
  );
}
