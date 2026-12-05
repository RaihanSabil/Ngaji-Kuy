import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "Ngaji Kuy! · Absensi dan Materi",
  description: "Sistem absensi dan materi Pengajian Remaja",
  applicationName: "Ngaji Kuy!",
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "Ngaji Kuy!", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0b3b2e",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={nunito.variable}>
      <body className="font-sans antialiased">
        <div className="latar-cair" aria-hidden="true"><i /><i /><i /></div>
        {children}
      </body>
    </html>
  );
}
