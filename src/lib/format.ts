export const money = (n: number) => (n === 0 ? "Free" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n));
export const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const hasStarted = (iso: string) => new Date(iso).getTime() <= Date.now();
/** ISO -> value for <input type="datetime-local"> in local time. */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
export const CATEGORIES = ["concert", "conference", "sports", "theatre"];
export const CATEGORY_STYLE: Record<string, string> = {
  concert: "from-fuchsia-500 to-purple-600",
  conference: "from-sky-500 to-indigo-600",
  sports: "from-emerald-500 to-teal-600",
  theatre: "from-amber-500 to-rose-500",
};
