import type { Metadata, Viewport } from "next";
import "@fontsource/open-sauce-sans/300.css";
import "@fontsource/open-sauce-sans/400.css";
import "@fontsource/open-sauce-sans/500.css";
import "@fontsource/open-sauce-sans/600.css";
import "@fontsource/open-sauce-sans/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Employee of the Year 2026 · Symufolk", template: "%s · Symufolk EOTY 2026" },
  description: "Recognising dedication. Celebrating excellence. Vote for Symufolk's Employee of the Year 2026.",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = { themeColor: "#0c0c2e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
