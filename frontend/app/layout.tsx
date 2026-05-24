import type { Metadata } from "next";
import "./globals.css";
import Navbar from "./components/Navbar";
import ToastHost from "./components/ToastHost";

export const metadata: Metadata = {
  title: "LeadRadar",
  description: "AI-powered lead generation engine"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-950 font-sans text-gray-100 antialiased">
        <Navbar />
        {children}
        <ToastHost />
      </body>
    </html>
  );
}
