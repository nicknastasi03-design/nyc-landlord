import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Outfit } from "next/font/google";
import "./globals.css";
import "./nycnow.css";
import NycNowBar from "@/components/NycNowBar";

const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"] });
const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["600"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://nycnow.app"),
  title: "LandlordCheck NYC — Housing Court Litigation & Bedbug History",
  description:
    "Check any NYC landlord LLC or apartment building for HPD housing-court litigation and annual bedbug filings.",
  // This app also answers on its own domains. nycnow.app is the address search engines should index.
  alternates: { canonical: "https://nycnow.app/landlord" },
  openGraph: {
    type: "website",
    siteName: "NYC Now",
    url: "https://nycnow.app/landlord",
    locale: "en_US",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${body.variable} ${outfit.variable} min-h-screen antialiased`}
      >
        <NycNowBar current="landlord" />
        {children}
      </body>
    </html>
  );
}
