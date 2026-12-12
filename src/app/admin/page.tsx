"use client";
import { useCallback, useEffect, useState } from "react";
import Alert from "@/components/Alert";
import RequireAuth from "@/components/RequireAuth";
import { api } from "@/lib/apiClient";
import { CATEGORIES, money, toLocalInput, when } from "@/lib/format";
import type { EventDto } from "@/lib/types";

const blank = { code: "", name: "", venue: "", category: "concert", dateTime: "", price: "0", seatsAvailable: "100" };
type Form = typeof blank;

function Admin() {
  const [events, setEvents] = useState<EventDto[]>([]);
  const [form, setForm] = useState<Form>(blank);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(() => api<EventDto[]>("/api/events?includePast=true").then(setEvents).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const bind = (k: keyof Form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }) });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setNotice("");
    const body = { ...form, dateTime: new Date(form.dateTime).toISOString(), price: Number(form.price), seatsAvailable: Number(form.seatsAvailable) };
    try {
      if (editingId) await api(`/api/events/${editingId}`, { method: "PUT", body });
      else await api("/api/events", { method: "POST", body });
      setNotice(editingId ? "Event updated." : "Event created.");
      setForm(blank); setEditingId(null); load();
    } catch (err) { setError((err as Error).message); }
  }

  function edit(ev: EventDto) {
    setEditingId(ev.id);
    setForm({ code: ev.code, name: ev.name, venue: ev.venue, category: ev.category, dateTime: toLocalInput(ev.dateTime), price: String(ev.price), seatsAvailable: String(ev.seatsAvailable) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(ev: EventDto) {
    if (!confirm(`Delete "${ev.name}"? Its bookings will be deleted too.`)) return;
    setError(""); setNotice("");
    try { await api(`/api/events/${ev.id}`, { method: "DELETE" }); setNotice("Event deleted."); load(); }
    catch (err) { setError((err as Error).message); }
  }

  async function addSeats(ev: EventDto) {
    const raw = prompt(`How many seats to add to "${ev.name}"?`, "50");
    if (raw === null) return;
    setError(""); setNotice("");
    try { await api(`/api/events/${ev.id}/add-seats`, { method: "POST", body: { seats: Number(raw) } }); setNotice("Seats added."); load(); }
    catch (err) { setError((err as Error).message); }
  }

  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold tracking-tight">Admin · Manage events</h1>
      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert kind="error">{error}</Alert>}

      <form onSubmit={save} className="mb-10 grid gap-4 rounded-2xl bg-white p-6 shadow ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <h2 className="text-lg font-bold sm:col-span-2 lg:col-span-4">{editingId ? "Edit event" : "Add a new event"}</h2>
        <div><label className="label" htmlFor="code">Event code</label><input id="code" className="input" required {...bind("code")} /></div>
        <div className="lg:col-span-2"><label className="label" htmlFor="name">Name</label><input id="name" className="input" required {...bind("name")} /></div>
        <div><label className="label" htmlFor="category">Category</label>
          <select id="category" className="input" {...bind("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="lg:col-span-2"><label className="label" htmlFor="venue">Venue</label><input id="venue" className="input" required {...bind("venue")} /></div>
        <div><label className="label" htmlFor="dt">Date &amp; time</label><input id="dt" type="datetime-local" className="input" required {...bind("dateTime")} /></div>
        <div className="flex gap-2">
          <div><label className="label" htmlFor="price">Price</label><input id="price" type="number" min={0} step="0.01" className="input" required {...bind("price")} /></div>
          <div><label className="label" htmlFor="seats">Seats</label><input id="seats" type="number" min={0} className="input" required {...bind("seatsAvailable")} /></div>
        </div>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <button className="btn-primary">{editingId ? "Save changes" : "Create event"}</button>
          {editingId && <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setForm(blank); }}>Cancel edit</button>}
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl bg-white shadow ring-1 ring-slate-200">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500">
            <tr>{["Code", "Name", "Venue", "When", "Price", "Seats", ""].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((ev) => (
              <tr key={ev.id}>
                <td className="px-4 py-3 font-mono text-xs">{ev.code}</td>
                <td className="px-4 py-3 font-semibold">{ev.name}<div className="text-xs font-normal capitalize text-slate-400">{ev.category}</div></td>
                <td className="px-4 py-3">{ev.venue}</td>
                <td className="px-4 py-3">{when(ev.dateTime)}</td>
                <td className="px-4 py-3">{money(ev.price)}</td>
                <td className="px-4 py-3">{ev.seatsAvailable}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button className="btn-ghost mr-1 !px-2 !py-1" onClick={() => addSeats(ev)}>+ Seats</button>
                  <button className="btn-ghost mr-1 !px-2 !py-1" onClick={() => edit(ev)}>Edit</button>
                  <button className="btn-danger !px-2 !py-1" onClick={() => remove(ev)}>Delete</button>
                </td>
              </tr>
            ))}
            {events.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-400">No events yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminPage() { return <RequireAuth admin><Admin /></RequireAuth>; }
