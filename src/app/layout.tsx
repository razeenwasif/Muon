import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { DesktopFlag } from "@/app/_components/desktop-flag";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Muon",
    template: "%s · Muon",
  },
  description: "Local-first, keyboard-first issue tracker that works with Baryon and Neutrino.",
};

export const viewport: Viewport = {
  themeColor: "#08090a",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`h-full antialiased ${inter.variable}`}>
      <body className="h-full">
        <DesktopFlag />
        {children}
      </body>
    </html>
  );
}
