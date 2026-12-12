export type Role = "user" | "admin";
export type BookingStatus = "confirmed" | "cancelled";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventDto {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string; // ISO-8601 UTC
  price: number;
  seatsAvailable: number;
}

export interface BookingDto {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  bookedAt: string;
  status: BookingStatus;
  event: { name: string; code: string; venue: string; dateTime: string };
  canCancel: boolean;
}
