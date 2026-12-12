"use client";
import { useState } from "react";
import { api } from "@/lib/apiClient";
import { money, when } from "@/lib/format";
import type { BookingDto, EventDto } from "@/lib/types";
import Alert from "./Alert";

export default function BookModal({ event, onClose, onBooked }: { event: EventDto; onClose: () => void; onBooked: (b: BookingDto) => void }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      onBooked(await api<BookingDto>(`/api/events/${event.id}/book`, { method: "POST", body: { tickets } }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-bold">Book tickets</h2>
        <p className="mt-1 text-sm text-slate-500">{event.name} · {when(event.dateTime)}</p>
        <div className="my-5">
          <label className="label" htmlFor="tickets">Number of tickets (max {event.seatsAvailable})</label>
          <div className="flex items-center gap-2">
            <button className="btn-ghost" onClick={() => setTickets((t) => Math.max(1, t - 1))} aria-label="Fewer">−</button>
            <input id="tickets" type="number" min={1} max={event.seatsAvailable} className="input text-center" value={tickets}
              onChange={(e) => setTickets(e.target.value === "" ? 0 : Number(e.target.value))} />
            <button className="btn-ghost" onClick={() => setTickets((t) => Math.min(event.seatsAvailable, t + 1))} aria-label="More">+</button>
          </div>
        </div>
        <div className="mb-4 flex justify-between rounded-lg bg-brand-50 px-4 py-3 text-sm">
          <span>Total</span>
          <strong className="text-brand-700">{valid ? money(Math.round(event.price * tickets * 100) / 100) : "—"}</strong>
        </div>
        {error && <Alert kind="error">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={!valid || busy} onClick={submit}>{busy ? "Booking…" : "Confirm booking"}</button>
        </div>
      </div>
    </div>
  );
}
