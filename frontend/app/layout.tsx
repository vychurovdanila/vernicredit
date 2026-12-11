import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "Vernicredit — законный возврат страховок и переплат по кредитам",
  description: "Vernicredit — законный возврат страховок и переплат по кредитам",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className={`${manrope.variable} scroll-smooth`}>
      <body className="min-h-screen bg-[#F4F7FB] text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}

