import LoginForm from "@/components/layout/LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 rounded-xl bg-white p-8 border border-gray-200">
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
