import { Heart } from "lucide-react";

export default function Credit({ className = "" }: { className?: string }) {
  return (
    <p
      className={`text-center text-xs leading-5 text-gray-500 ${className}`}
    >
      Dibuat dengan{" "}
      <Heart
        size={12}
        aria-label="cinta"
        className="mx-0.5 inline -translate-y-px fill-orange-500 text-orange-500"
      />{" "}
      oleh <span className="font-semibold text-gray-700">Ruspian Majid</span>
    </p>
  );
}
