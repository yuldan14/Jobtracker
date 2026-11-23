import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jobtracker - Dashboard Pelacak Lamaran Kerja",
  description: "Aplikasi pelacak proses lamaran pekerjaan dengan visualisasi statistik dan manajemen data terintegrasi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
