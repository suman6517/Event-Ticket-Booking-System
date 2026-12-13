import { CircleAlert, CircleCheck } from "lucide-react";

export default function FormAlert({ variant = "error", children }) {
  const isError = variant === "error";
  const Icon = isError ? CircleAlert : CircleCheck;

  return (
    <div
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
        isError
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"
      }`}
    >
      <Icon className="mt-0.5 h-4.5 w-4.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}
