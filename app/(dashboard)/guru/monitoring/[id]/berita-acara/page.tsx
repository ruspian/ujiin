import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import BeritaAcaraClient from "@/components/layout/berita-acara/BeritaAcaraClient";

export default async function BeritaAcaraPengawasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const user = session?.user;
  if (!user?.id || (user.role !== "GURU" && user.role !== "ADMIN")) redirect("/login");

  const exam = await prisma.exam.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      supervisorId: true,
      authorId: true,
      subject: { select: { name: true } },
    },
  });
  if (!exam) redirect("/guru/monitoring");
  if (
    user.role === "GURU" &&
    exam.supervisorId !== user.id &&
    exam.authorId !== user.id
  ) {
    redirect("/guru/monitoring");
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/guru/monitoring/${exam.id}`}
          className="mb-2 inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-teal-700"
        >
          <ArrowLeft size={16} /> Kembali ke monitoring
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Berita Acara & Absen</h1>
        <p className="text-sm text-gray-500">
          {exam.title} • {exam.subject.name}
        </p>
      </div>
      <BeritaAcaraClient examId={exam.id} />
    </div>
  );
}
