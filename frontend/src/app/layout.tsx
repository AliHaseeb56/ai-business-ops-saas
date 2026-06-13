import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Sidebar from "@/components/Sidebar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Business Operations Assistant",
  description: "Enterprise multi-tenant RAG platform for corporate intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark`}
    >
      <body className="min-h-screen flex bg-neutral-950 text-neutral-100 antialiased font-sans">
        <Sidebar />
        <main className="flex-1 h-screen overflow-y-auto bg-neutral-950">
          {children}
        </main>
      </body>
    </html>
  );
}
