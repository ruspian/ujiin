import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
      <p className="text-6xl font-semibold tracking-tight text-gray-900">404</p>
      <h1 className="mt-4 text-xl font-semibold text-gray-900">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-sm text-sm text-gray-600">
        Alamatnya mungkin salah atau halamannya sudah dipindah.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/"
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Beranda
        </Link>
        <Link
          href="/dashboard"
          className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}
