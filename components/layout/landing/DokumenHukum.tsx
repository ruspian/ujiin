import Link from "next/link";

type Bagian = { judul: string; isi: string };

type Props = {
  judul: string;
  pengantar: string;
  bagian: Bagian[];
};

export default function DokumenHukum({ judul, pengantar, bagian }: Props) {
  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="mx-auto max-w-3xl px-6 pt-16 lg:px-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
          {judul}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-center leading-7 text-gray-600">
          {pengantar}
        </p>

        <div className="mt-12 divide-y divide-gray-200 border-y border-gray-200">
          {bagian.map((b) => (
            <section key={b.judul} className="py-6">
              <h2 className="font-semibold text-gray-900">{b.judul}</h2>
              <p className="mt-2 leading-7 text-gray-600">{b.isi}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/"
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
