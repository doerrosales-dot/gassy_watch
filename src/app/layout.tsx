import type { Metadata } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import IdleLogout from "@/components/IdleLogout";
import SiteChrome from "@/components/SiteChrome";
import "./globals.css";

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Gassy Watch Repair",
  description:
    "Precision watch repair, servicing, and restoration by Gassy Watch Repair.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-surface text-ink">
        <IdleLogout />
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
