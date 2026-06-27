import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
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
  title: "Study Agent",
  description: "AI-powered study companion",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full bg-zinc-950 text-zinc-100">
        <div className="border-b border-zinc-800 bg-zinc-950/95 px-4 py-4 backdrop-blur-sm sm:px-6">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-sky-300/70">Study Agent</p>
            </div>
            <nav className="flex items-center gap-3 text-sm text-zinc-200">
              <Link href="/" className="rounded-full px-4 py-2 transition hover:bg-zinc-800/80">
                Chat
              </Link>
              <Link href="/dashboard" className="rounded-full px-4 py-2 transition hover:bg-zinc-800/80">
                Dashboard
              </Link>
            </nav>
          </div>
        </div>
        {children}
      </body>
    </html>
  );
}
