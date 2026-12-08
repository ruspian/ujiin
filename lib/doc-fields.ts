import type { TemplateTag } from "@/lib/doc-template";

/** Penanda yang diisi otomatis dari data server (tidak perlu diketik pengawas). */
export const SERVER_FIELDS: { name: string; label: string }[] = [
  { name: "NAMA_SEKOLAH", label: "Nama sekolah" },
  { name: "ALAMAT_SEKOLAH", label: "Alamat sekolah" },
  { name: "TELEPON_SEKOLAH", label: "Telepon sekolah" },
  { name: "NPSN", label: "NPSN sekolah" },
  { name: "JUDUL_UJIAN", label: "Judul jadwal ujian" },
  { name: "MAPEL", label: "Mata pelajaran" },
  { name: "JENIS_UJIAN", label: "Jenis ujian" },
  { name: "TAHUN_AJARAN", label: "Tahun ajaran" },
  { name: "SEMESTER", label: "Semester" },
  { name: "KELAS", label: "Kelas peserta (gabungan)" },
  { name: "RUANG", label: "Ruang peserta" },
  { name: "SESI", label: "Sesi peserta" },
  { name: "HARI", label: "Hari pelaksanaan" },
  { name: "TANGGAL", label: "Tanggal pelaksanaan (01/12/2026)" },
  { name: "TANGGAL_LENGKAP", label: "Tanggal lengkap (1 Desember 2026)" },
  { name: "TGL", label: "Tanggal saja (1)" },
  { name: "BULAN", label: "Nama bulan (Desember)" },
  { name: "TAHUN", label: "Tahun (2026)" },
  { name: "WAKTU_MULAI", label: "Jam mulai" },
  { name: "WAKTU_SELESAI", label: "Jam selesai" },
  { name: "DURASI", label: "Durasi (menit)" },
  { name: "PENGAWAS", label: "Nama pengawas yang bertugas (pengganti bila ada)" },
  { name: "PENGAWAS_UTAMA", label: "Nama pengawas utama (sesuai jadwal)" },
  { name: "TTD_PENGAWAS", label: "Tanda tangan pengawas (gambar, tulis {{%TTD_PENGAWAS}})" },
  { name: "JUMLAH_PESERTA", label: "Jumlah peserta" },
  { name: "JUMLAH_HADIR", label: "Jumlah hadir" },
  { name: "JUMLAH_TIDAK_HADIR", label: "Jumlah tidak hadir" },
  { name: "NAMA_TIDAK_HADIR", label: "Nama siswa tidak hadir" },
];

/** Penanda di dalam perulangan {{#SISWA}} ... {{/SISWA}} (satu baris per siswa). */
export const STUDENT_LOOP_NAME = "SISWA";
export const STUDENT_FIELDS: { name: string; label: string }[] = [
  { name: "NO", label: "Nomor urut" },
  { name: "NAMA", label: "Nama siswa" },
  { name: "NISN", label: "NISN" },
  { name: "KELAS", label: "Kelas siswa" },
  { name: "RUANG", label: "Ruang siswa" },
  { name: "SESI", label: "Sesi siswa" },
  { name: "STATUS", label: "Hadir / Tidak hadir" },
  { name: "JAM_HADIR", label: "Jam absen" },
  { name: "TTD", label: "Tanda tangan (gambar, tulis {{%TTD}})" },
  { name: "NO_GANJIL", label: "Nomor, hanya terisi untuk urutan ganjil" },
  { name: "NO_GENAP", label: "Nomor, hanya terisi untuk urutan genap" },
  { name: "TTD_GANJIL", label: "Tanda tangan urutan ganjil (kolom kiri, {{%TTD_GANJIL}})" },
  { name: "TTD_GENAP", label: "Tanda tangan urutan genap (kolom kanan, {{%TTD_GENAP}})" },
];

/** Kunci isian pengawas (bukan kolom template): nama pengawas pengganti. */
export const REPLACEMENT_KEY = "PENGAWAS_PENGGANTI";

/** Kunci tanda tangan pengawas (PNG data URL) yang disimpan bersama isian berita acara. */
export const SIGNATURE_KEY = "TTD_PENGAWAS";

/** Pengawas pengganti login memakai akun pengawas utama: namanya dipakai di dokumen bila diisi. */
export const resolveSupervisorName = (main: string | null | undefined, replacement: unknown): string => {
  const sub = typeof replacement === "string" ? replacement.trim() : "";
  return sub || (main ?? "");
};

export const RESERVED_KEYS = new Set([
  REPLACEMENT_KEY,
  ...SERVER_FIELDS.map((f) => f.name),
  ...STUDENT_FIELDS.map((f) => f.name),
  STUDENT_LOOP_NAME,
]);

/** Penanda otomatis yang tidak boleh ditimpa pengawas (gambar, atau punya alur sendiri). */
export const LOCKED_AUTO = new Set(["TTD_PENGAWAS", "PENGAWAS", "PENGAWAS_UTAMA"]);

/** Penanda otomatis yang dipakai template dan boleh diedit pengawas (mis. {{JUMLAH_HADIR}}). */
export const editableAutoFieldsOf = (
  tags: TemplateTag[],
): { name: string; label: string }[] => {
  const used = new Set(tags.filter((t) => t.kind === "value").map((t) => t.name));
  return SERVER_FIELDS.filter((f) => used.has(f.name) && !LOCKED_AUTO.has(f.name));
};

/** Penanda buatan admin yang harus diisi manual oleh pengawas (mis. {{KEJADIAN}}). */
export const customFieldsOf = (tags: TemplateTag[]): TemplateTag[] =>
  tags.filter((t) => t.kind === "value" && !RESERVED_KEYS.has(t.name));

const LONG_TEXT = /CATATAN|KEJADIAN|URAIAN|KETERANGAN|HAMBATAN|MASALAH/;
export const isLongField = (name: string): boolean => LONG_TEXT.test(name);

export const humanizeField = (name: string): string =>
  name
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
