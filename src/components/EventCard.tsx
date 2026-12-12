"use client";
import type { EventDto } from "@/lib/types";
import { CATEGORY_STYLE, hasStarted, money, when } from "@/lib/format";

export default function EventCard({ event, onBook }: { event: EventDto; onBook: (e: EventDto) => void }) {
  const started = hasStarted(event.dateTime);
  const soldOut = event.seatsAvailable === 0;
  const disabled = started || soldOut;
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-slate-200 transition hover:-translate-y-1 hover:shadow-xl">
      <div className={`flex h-24 items-end bg-gradient-to-br p-4 ${CATEGORY_STYLE[event.category] ?? "from-slate-500 to-slate-700"}`}>
        <span className="rounded-full bg-white/25 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-white backdrop-blur">{event.category}</span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="text-lg font-bold leading-snug">{event.name}</h3>
        <p className="text-sm text-slate-500">📍 {event.venue}</p>
        <p className="text-sm text-slate-500">🗓️ {when(event.dateTime)}</p>
        <p className="text-xs text-slate-400">Code: {event.code}</p>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <p className="text-xl font-extrabold text-brand-700">{money(event.price)}</p>
            <p className={`text-xs font-medium ${soldOut ? "text-rose-600" : event.seatsAvailable <= 10 ? "text-amber-600" : "text-slate-500"}`}>
              {soldOut ? "Sold out" : `${event.seatsAvailable} seats left`}
            </p>
          </div>
          <button className="btn-primary" disabled={disabled} onClick={() => onBook(event)}>
            {started ? "Started" : soldOut ? "Sold out" : "Book"}
          </button>
        </div>
      </div>
    </article>
  );
}
