"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Alert from "./Alert";
import { useAuth } from "./AuthProvider";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (isLogin) await login(f.email, f.password);
      else await register(f.name, f.email, f.password);
      router.push("/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value }) });

  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
      <h1 className="text-2xl font-extrabold">{isLogin ? "Welcome back" : "Create your account"}</h1>
      <p className="mb-6 text-sm text-slate-500">{isLogin ? "Log in to book your next event." : "Join to discover and book events."}</p>
      {error && <Alert kind="error">{error}</Alert>}
      <form onSubmit={submit} className="space-y-4">
        {!isLogin && <div><label className="label" htmlFor="name">Name</label><input id="name" className="input" required {...bind("name")} /></div>}
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" required {...bind("email")} /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" minLength={isLogin ? undefined : 8} className="input" required {...bind("password")} />
          {!isLogin && <p className="mt-1 text-xs text-slate-400">At least 8 characters.</p>}</div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        {isLogin ? <>New here? <Link className="font-semibold text-brand-600" href="/register">Create an account</Link></> : <>Already registered? <Link className="font-semibold text-brand-600" href="/login">Log in</Link></>}
      </p>
    </div>
  );
}
