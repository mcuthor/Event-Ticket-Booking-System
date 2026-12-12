export default function Alert({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const c = kind === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700";
  return <div role={kind === "error" ? "alert" : "status"} className={`mb-4 rounded-lg border px-4 py-2 text-sm ${c}`}>{children}</div>;
}
