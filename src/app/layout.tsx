import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
import { NavHeader } from "@/shared/ui/nav-header";
import { Toaster } from "@/shared/ui/sonner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "WONK", "opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Smart Blood",
  description:
    "Upload blood test results, review AI-extracted biomarkers, see trends over time, and chat about your health data.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <NavHeader />
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-16 md:px-12 md:py-20 lg:px-20 lg:py-24">
          {children}
        </main>
        <Toaster />
      </body>
    </html>
  );
}
