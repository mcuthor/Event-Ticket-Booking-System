import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Ticketly - Book events you'll love",
  description: "Discover and book concerts, conferences, sports and theatre.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 pb-16">{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
