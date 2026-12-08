"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { prepareStudentCard } from "@/actions/student";
import { Loader2 } from "lucide-react";
import { PrintStudentData } from "@/types/student";
import KartuCetakView from "@/components/layout/siswa/KartuCetakView";

export default function CetakKartuSiswaPage() {
  const { studentId } = useParams();
  const [students, setStudents] = useState<PrintStudentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [tahun, setTahun] = useState("");
  const [pesan, setPesan] = useState("");

  useEffect(() => {
    async function loadData() {
      const res = await prepareStudentCard(studentId as string);
      if (res.success && res.data) {
        setStudents(res.data as PrintStudentData[]);
        setTahun(res.tahunPelajaran ?? "");
      } else {
        setPesan(res.message ?? "Gagal menyiapkan kartu.");
      }
      setLoading(false);
    }
    loadData();
  }, [studentId]);

  if (loading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  if (students.length === 0)
    return <p className="p-8 text-center text-gray-600">{pesan}</p>;

  return (
    <KartuCetakView
      students={students}
      tahun={tahun}
      judul="Kartu Ujian (satu siswa)"
    />
  );
}
