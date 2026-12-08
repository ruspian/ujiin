import Link from "next/link";

type Langkah = {
  judul: string;
  isi: string;
  catatan?: string[];
  perintah?: string;
};

type Tautan = { href: string; label: string; utama?: boolean };

type Props = {
  judul: string;
  pengantar: string;
  langkah: Langkah[];
  tautan: Tautan[];
};

export default function DaftarLangkah({
  judul,
  pengantar,
  langkah,
  tautan,
}: Props) {
  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="mx-auto max-w-3xl px-6 pt-16 lg:px-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
          {judul}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-center leading-7 text-gray-600">
          {pengantar}
        </p>

        <ol className="mt-12 space-y-10">
          {langkah.map((l, i) => (
            <li key={l.judul} className="grid grid-cols-[2rem_1fr] gap-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-300 text-sm font-medium text-gray-700">
                {i + 1}
              </span>
              <div className="min-w-0">
                <h2 className="font-semibold text-gray-900">{l.judul}</h2>
                <p className="mt-1.5 leading-7 text-gray-600">{l.isi}</p>
                {l.perintah && (
                  <pre className="mt-3 overflow-x-auto rounded-lg bg-gray-900 p-4 text-sm leading-6 text-gray-100">
                    <code>{l.perintah}</code>
                  </pre>
                )}
                {l.catatan && (
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-gray-600">
                    {l.catatan.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-wrap justify-center gap-3">
          {tautan.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={
                t.utama
                  ? "rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800"
                  : "rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              }
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
