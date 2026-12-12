"use client";
import { useCallback, useEffect, useState } from "react";
import Alert from "@/components/Alert";
import BookModal from "@/components/BookModal";
import EventCard from "@/components/EventCard";
import RequireAuth from "@/components/RequireAuth";
import { api } from "@/lib/apiClient";
import { CATEGORIES } from "@/lib/format";
import type { EventDto } from "@/lib/types";

const EMPTY = { q: "", category: "", from: "", to: "", minPrice: "", maxPrice: "" };

function Events() {
  const [filters, setFilters] = useState(EMPTY);
  const [events, setEvents] = useState<EventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [booking, setBooking] = useState<EventDto | null>(null);

  const load = useCallback(async (f: typeof EMPTY) => {
    setLoading(true);
    setError("");
    try {
      const sp = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => v && sp.set(k, k === "from" || k === "to" ? new Date(v).toISOString() : v));
      setEvents(await api<EventDto[]>(`/api/events/search?${sp}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced reload whenever filters change.
  useEffect(() => {
    const t = setTimeout(() => load(filters), 250);
    return () => clearTimeout(t);
  }, [filters, load]);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  return (
    <>
      <section className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Upcoming events</h1>
        <p className="text-slate-500">Find your next unforgettable experience.</p>
      </section>

      <section className="mb-8 grid gap-3 rounded-2xl bg-white p-4 shadow ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-6" aria-label="Search and filter">
        <div className="lg:col-span-2"><label className="label" htmlFor="q">Search</label><input id="q" className="input" placeholder="Name, venue or code" value={filters.q} onChange={set("q")} /></div>
        <div><label className="label" htmlFor="cat">Category</label>
          <select id="cat" className="input" value={filters.category} onChange={set("category")}>
            <option value="">All</option>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select></div>
        <div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="input" value={filters.from} onChange={set("from")} /></div>
        <div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="input" value={filters.to} onChange={set("to")} /></div>
        <div className="flex gap-2">
          <div><label className="label" htmlFor="min">Min $</label><input id="min" type="number" min={0} className="input" value={filters.minPrice} onChange={set("minPrice")} /></div>
          <div><label className="label" htmlFor="max">Max $</label><input id="max" type="number" min={0} className="input" value={filters.maxPrice} onChange={set("maxPrice")} /></div>
        </div>
        <div className="sm:col-span-2 lg:col-span-6"><button className="btn-ghost" onClick={() => setFilters(EMPTY)}>Clear filters</button></div>
      </section>

      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}
      {loading ? (
        <p className="py-16 text-center text-slate-500">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 py-16 text-center text-slate-500">No events match your search.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => <EventCard key={ev.id} event={ev} onBook={setBooking} />)}
        </div>
      )}

      {booking && (
        <BookModal event={booking} onClose={() => setBooking(null)}
          onBooked={(b) => { setBooking(null); setNotice(`Booked ${b.tickets} ticket(s) for ${b.event.name}. See "My Bookings".`); load(filters); }} />
      )}
    </>
  );
}

export default function Home() {
  return <RequireAuth><Events /></RequireAuth>;
}
