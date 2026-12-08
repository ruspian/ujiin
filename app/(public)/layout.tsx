import Footer from "@/components/layout/shared/Footer";
import Navbar from "@/components/layout/navigation/Navbar";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar isPublic={true} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
