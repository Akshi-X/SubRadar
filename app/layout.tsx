import type { Metadata } from "next";
import { Inter, Syne } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
});

export const metadata: Metadata = {
  title: "SubRadar — Automated Subscription Tracker",
  description: "Connect your Gmail to automatically scan and track all your active subscriptions, renewal dates, and spend with zero manual effort.",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${syne.variable}`}>
      <body className="font-inter bg-darkBg text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

