"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "./AuthProvider";

/** Redirects anonymous visitors to /login (and non-admins away from admin pages). */
export default function RequireAuth({ admin = false, children }: { admin?: boolean; children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (admin && user.role !== "admin") router.replace("/");
  }, [ready, user, admin, router]);
  if (!ready || !user || (admin && user.role !== "admin")) return <p className="py-20 text-center text-slate-500">Loading…</p>;
  return <>{children}</>;
}
