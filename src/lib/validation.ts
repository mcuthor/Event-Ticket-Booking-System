import { badRequest } from "./errors";

/** Required, non-empty trimmed string. */
export function requireString(value: unknown, field: string, max = 200): string {
  if (typeof value !== "string" || value.trim() === "") throw badRequest(`${field} is required`);
  const v = value.trim();
  if (v.length > max) throw badRequest(`${field} must be at most ${max} characters`);
  return v;
}

/** Whole number >= min. Rejects floats, strings, NaN, null. */
export function requireWholeNumber(value: unknown, field: string, min = 1): number {
  if (typeof value !== "number" || !Number.isInteger(value)) throw badRequest(`${field} must be a whole number`);
  if (value < min) throw badRequest(`${field} must be at least ${min}`);
  return value;
}

/** Non-negative finite number (price). */
export function requirePrice(value: unknown, field = "price"): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw badRequest(`${field} must be a non-negative number`);
  return Math.round(value * 100) / 100;
}

/** Parses a date/time and returns it normalised to an ISO UTC string. */
export function requireDate(value: unknown, field = "dateTime"): string {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) throw badRequest(`${field} must be a valid date-time`);
  return new Date(value).toISOString();
}

export function requireEmail(value: unknown): string {
  const email = requireString(value, "email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest("email is not valid");
  return email;
}
