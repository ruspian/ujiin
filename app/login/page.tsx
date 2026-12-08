import { BookOpen } from "lucide-react";
import LoginForm from "@/components/layout/auth/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-xl bg-white p-8 border border-gray-200">
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <BookOpen size={18} />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">
              Uji<span className="text-teal-600">in</span>
            </span>
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            Masuk guru dan admin
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Pakai username yang terdaftar.
          </p>
        </div>

        <LoginForm />
      </div>
    </div>
  );
}
