"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function Navbar() {
  const { user, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const link = (href: string, label: string) => (
    <Link href={href} className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${path === href ? "bg-white/20 text-white" : "text-white/80 hover:text-white"}`}>
      {label}
    </Link>
  );
  return (
    <header className="mb-8 bg-gradient-to-r from-brand-900 via-brand-700 to-fuchsia-600 shadow-lg">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-white">🎟️ Ticketly</Link>
        <div className="flex flex-wrap items-center gap-1">
          {link("/", "Events")}
          {user && link("/bookings", "My Bookings")}
          {user?.role === "admin" && link("/admin", "Admin")}
          {user ? (
            <>
              <span className="hidden px-2 text-sm text-white/70 sm:inline">Hi, {user.name}</span>
              <button onClick={() => { logout(); router.push("/login"); }} className="rounded-md bg-white/15 px-3 py-1.5 text-sm font-medium text-white hover:bg-white/25">Logout</button>
            </>
          ) : (
            <>
              {link("/login", "Login")}
              <Link href="/register" className="rounded-md bg-white px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50">Sign up</Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
