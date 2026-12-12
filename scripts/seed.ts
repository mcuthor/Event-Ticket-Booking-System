/**
 * Seeds an admin account and sample events.  Usage: npm run seed
 * Reads ADMIN_EMAIL / ADMIN_PASSWORD from the environment (defaults in .env.example).
 */
import { openDatabase } from "../src/lib/db";
import { registerUser } from "../src/services/authService";
import { createEvent } from "../src/services/eventService";

const db = openDatabase(process.env.DATABASE_PATH ?? "./data/ticketly.db");
const email = process.env.ADMIN_EMAIL ?? "admin@ticketly.dev";
const password = process.env.ADMIN_PASSWORD ?? "Admin@12345";

if (!db.prepare("SELECT 1 FROM users WHERE email = ?").get(email.toLowerCase())) {
  registerUser(db, { name: "Admin", email, password }, "admin");
  console.log(`Created admin ${email}`);
} else console.log(`Admin ${email} already exists`);

const day = 86_400_000;
const at = (d: number, h = 19) => {
  const t = new Date(Date.now() + d * day);
  t.setUTCHours(h, 0, 0, 0);
  return t.toISOString();
};
const samples = [
  { code: "CON-001", name: "Neon Nights Live", venue: "Skyline Arena", category: "concert", dateTime: at(7), price: 79, seatsAvailable: 200 },
  { code: "CON-002", name: "Acoustic Sunsets", venue: "Riverside Amphitheatre", category: "concert", dateTime: at(21), price: 35, seatsAvailable: 120 },
  { code: "CNF-001", name: "DevSummit 2027", venue: "Metro Convention Centre", category: "conference", dateTime: at(30, 9), price: 149, seatsAvailable: 500 },
  { code: "SPT-001", name: "City Derby: United vs Rovers", venue: "Central Stadium", category: "sports", dateTime: at(12, 16), price: 45, seatsAvailable: 1000 },
  { code: "THR-001", name: "Hamlet - Reimagined", venue: "Old Vic Playhouse", category: "theatre", dateTime: at(15, 20), price: 60, seatsAvailable: 80 },
  { code: "THR-002", name: "Improv Comedy Night", venue: "The Laugh Loft", category: "theatre", dateTime: at(4, 21), price: 18, seatsAvailable: 5 },
];
for (const s of samples) {
  const exists = db.prepare("SELECT 1 FROM events WHERE code = ?").get(s.code);
  if (!exists) createEvent(db, s);
}
console.log("Seed complete.");
