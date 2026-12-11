import type { Metadata } from "next";
import { DM_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import "./globals.css";
import NycNowBar from "@/components/NycNowBar";

const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});
const jetbrainsMono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "LandlordCheck NYC — Housing Court Litigation & Bedbug History",
  description:
    "Check any NYC landlord LLC or apartment building for HPD housing-court litigation and annual bedbug filings.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body
        className={`${dmSans.variable} ${newsreader.variable} ${jetbrainsMono.variable} min-h-screen antialiased`}
      >
        <NycNowBar current="landlord" />
        {children}
      </body>
    </html>
  );
}
