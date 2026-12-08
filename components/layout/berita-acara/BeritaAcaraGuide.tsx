"use client";

import { useState } from "react";
import { BookOpen, X } from "lucide-react";

type Role = "admin" | "pengawas" | "siswa" | "template";

const TABS: { id: Role; label: string }[] = [
  { id: "admin", label: "Admin" },
  { id: "pengawas", label: "Guru Pengawas" },
  { id: "siswa", label: "Siswa" },
  { id: "template", label: "Penulisan Template" },
];

const Code = ({ children }: { children: string }) => (
  <span className="rounded bg-gray-100 px-1 font-mono text-[13px] text-teal-700">{children}</span>
);

const STEPS: Record<Exclude<Role, "template">, { title: string; body: React.ReactNode }[]> = {
  admin: [
    {
      title: "Siapkan template",
      body: <>Unduh contoh template, ubah di Word sesuai format sekolah. Contoh tersedia untuk daftar hadir dan berita acara.</>,
    },
    {
      title: "Unggah template",
      body: <>Unggah file <Code>.docx</Code> di kartu yang sesuai. Sistem otomatis mendeteksi penanda di dalamnya.</>,
    },
    {
      title: "Aktifkan",
      body: <>Klik <b>Pakai template ini</b>. Hanya satu template per jenis yang aktif, dan template yang aktif dipakai semua pengawas.</>,
    },
    {
      title: "Pastikan data siap",
      body: <>Jadwal ujian sudah memiliki pengawas, dan kelas serta siswanya sudah terdaftar. Nama siswa di daftar hadir diambil dari data itu.</>,
    },
  ],
  pengawas: [
    {
      title: "Buka halaman absen",
      body: <>Di menu <b>Monitoring</b>, klik <b>Berita Acara &amp; Absen</b> pada jadwal yang sedang berlangsung.</>,
    },
    {
      title: "Tampilkan QR ke siswa",
      body: <>Perlihatkan QR atau sebutkan kode 6 karakter bagi siswa yang kameranya bermasalah. Kode bisa diganti dengan tombol <b>Ganti kode</b>.</>,
    },
    {
      title: "Pantau kehadiran",
      body: <>Daftar siswa ter-update sendiri saat siswa selesai absen. Tanda tangan masuk otomatis ke daftar hadir.</>,
    },
    {
      title: "Pengawas pengganti",
      body: <>Bila pengawas utama berhalangan, centang pengganti lalu isi namanya. Nama itu dipakai di berita acara dan daftar hadir. Isi juga NIP pengganti.</>,
    },
    {
      title: "Isi berita acara",
      body: <>Kolom bertanda &quot;otomatis&quot; (mapel, waktu, jumlah hadir, dll.) terisi dari data sistem dan boleh diubah bila kenyataan di lapangan berbeda; yang diubah diberi tanda &quot;diubah manual&quot;. Kolom lain, seperti catatan kejadian dan NIP, diisi manual. Lalu tanda tangan pengawas di kotak yang tersedia dan klik Simpan.</>,
    },
    {
      title: "Simpan dokumen",
      body: <>Klik <b>Unduh PDF</b> untuk satu file berisi berita acara dan daftar hadir, atau <b>Unduh Word</b> bila perlu diedit.</>,
    },
  ],
  siswa: [
    {
      title: "Login",
      body: <>Masuk dengan NISN dan password, atau scan QR di kartu ujian.</>,
    },
    {
      title: "Klik Absen Kehadiran",
      body: <>Tombol ada di portal siswa dan baru bisa dipakai setelah jadwal ujian dimulai sampai selesai.</>,
    },
    {
      title: "Scan QR atau ketik kode",
      body: <>Scan QR dari pengawas, atau pilih <b>Ketik Kode</b> bila kamera tidak bisa dipakai.</>,
    },
    {
      title: "Tanda tangan",
      body: <>Coret tanda tangan di kotak yang muncul. Tombol <b>Hapus</b> untuk mengulang, lalu klik <b>Kirim</b>. Satu siswa hanya bisa absen sekali per jadwal.</>,
    },
  ],
};

function Steps({ role }: { role: Exclude<Role, "template"> }) {
  return (
    <ol className="space-y-3">
      {STEPS[role].map((step, i) => (
        <li key={step.title} className="flex gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
            {i + 1}
          </span>
          <div className="text-sm text-gray-600">
            <p className="font-bold text-gray-900">{step.title}</p>
            <p>{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function TemplateHelp() {
  return (
    <ul className="space-y-3 text-sm text-gray-600">
      <li>
        Tulis penanda dengan kurung kurawal ganda dan huruf besar, contoh <Code>{"{{MAPEL}}"}</Code>. Saat dokumen dibuat, penanda diganti data dari server.
      </li>
      <li>
        <b className="text-gray-900">Daftar hadir:</b> buat tabel dengan satu baris berisi{" "}
        <Code>{"{{#SISWA}}{{NO}}"}</Code> <Code>{"{{NAMA}}"}</Code> <Code>{"{{%TTD}}{{/SISWA}}"}</Code>. Baris itu diulang otomatis untuk setiap siswa.
      </li>
      <li>
        Tanda tangan zig-zag (ganjil kiri, genap kanan): pakai <Code>{"{{NO_GANJIL}}"}</Code> <Code>{"{{%TTD_GANJIL}}"}</Code> di kolom kiri dan <Code>{"{{NO_GENAP}}"}</Code> <Code>{"{{%TTD_GENAP}}"}</Code> di kolom kanan.
      </li>
      <li>
        <b className="text-gray-900">Berita acara:</b> penanda yang tidak ada di daftar penanda, misalnya <Code>{"{{CATATAN}}"}</Code>, otomatis menjadi kolom isian untuk pengawas.
      </li>
      <li>
        Jangan menghapus <Code>{"{{#SISWA}}"}</Code> atau <Code>{"{{/SISWA}}"}</Code>, karena tabel hanya akan menampilkan satu baris.
      </li>
    </ul>
  );
}

/** Tombol bantuan: membuka popup alur pemakaian untuk admin, pengawas, dan siswa. */
export default function BeritaAcaraGuide() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Role>("admin");

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-secondary">
        <BookOpen size={16} /> Cara Pemakaian
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cara pemakaian berita acara dan absen"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="text-lg font-bold text-gray-900">Cara Pemakaian dan Alur</h2>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 pt-2">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`whitespace-nowrap rounded-t-lg px-3 py-2 text-sm font-bold ${
                    tab === t.id
                      ? "border-b-2 border-teal-600 text-teal-700"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto px-5 py-5">
              {tab === "template" ? <TemplateHelp /> : <Steps role={tab} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
