import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Pengajian Remaja",
  description: "Sistem absensi Pengajian Remaja",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={nunito.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
