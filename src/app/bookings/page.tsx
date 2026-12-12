"use client";
import { useEffect, useState } from "react";
import Alert from "@/components/Alert";
import RequireAuth from "@/components/RequireAuth";
import { api } from "@/lib/apiClient";
import { money, when } from "@/lib/format";
import type { BookingDto } from "@/lib/types";

function Bookings() {
  const [items, setItems] = useState<BookingDto[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = () => api<BookingDto[]>("/api/bookings/me").then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function cancel(b: BookingDto) {
    if (!confirm(`Cancel ${b.tickets} ticket(s) for ${b.event.name}?`)) return;
    setError(""); setNotice("");
    try {
      await api(`/api/bookings/${b.id}/cancel`, { method: "POST" });
      setNotice("Booking cancelled. Your tickets were returned.");
      load();
    } catch (e) { setError((e as Error).message); }
  }

  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">My bookings</h1>
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}
      {items === null ? <p className="py-16 text-center text-slate-500">Loading…</p>
        : items.length === 0 ? <p className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-slate-500">You have no bookings yet.</p>
        : (
          <ul className="space-y-4">
            {items.map((b) => (
              <li key={b.id} className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">{b.event.name}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.status === "confirmed" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{b.status}</span>
                  </div>
                  <p className="text-sm text-slate-500">📍 {b.event.venue} · 🗓️ {when(b.event.dateTime)}</p>
                  <p className="text-sm text-slate-500">{b.tickets} ticket(s) × {money(b.pricePerTicket)} = <strong className="text-slate-800">{money(b.totalPrice)}</strong></p>
                  <p className="text-xs text-slate-400">Booked {when(b.bookedAt)} · #{b.id}</p>
                </div>
                {b.canCancel && <button className="btn-danger" onClick={() => cancel(b)}>Cancel</button>}
              </li>
            ))}
          </ul>
        )}
    </>
  );
}

export default function BookingsPage() { return <RequireAuth><Bookings /></RequireAuth>; }
