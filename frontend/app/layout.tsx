import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import PwaRegistrar from "@/components/PwaRegistrar";
import "./globals.css";

// Lock the mobile viewport to the device width. viewport-fit=cover is
// intentionally omitted: it makes Android Chrome stretch the page under the
// system navigation gesture bar, which paints a blue strip at the bottom edge.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FFFFFF",
};

export const metadata: Metadata = {
  title: "Vernicredit — законный возврат страховок и переплат по кредитам",
  description: "Vernicredit — законный возврат страховок и переплат по кредитам",
  // PWA: link the web app manifest and the raster/vector brand icons used by
  // browsers, Android install prompts and the iOS "add to home screen" flow
  // (iOS Safari only accepts PNG for the home screen icon).
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className="font-sans scroll-smooth">
      <head>
        {/* Expose the font family through the CSS variable consumed by the
            Tailwind font stack so `font-sans` keeps resolving to Manrope. */}
        <style
          dangerouslySetInnerHTML={{
            __html: ":root{--font-manrope:'Manrope',system-ui,sans-serif;}",
          }}
        />
        {/* Load the Manrope font via a plain stylesheet link instead of
            next/font/google so the production build never depends on a live
            network request to fonts.googleapis.com (which breaks clean Docker
            builds with "An error occurred in next/font"). */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#F4F7FB] text-slate-900 antialiased">
        {children}
        {/* Client-side service worker registration for the installable PWA. */}
        <PwaRegistrar />
      </body>
    </html>
  );
}

