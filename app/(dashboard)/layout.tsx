import Credit from "@/components/layout/shared/Credit";
import Navbar from "@/components/layout/navigation/Navbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="mt-auto px-4 pb-6 pt-2">
        <Credit />
      </footer>
    </div>
  );
}
