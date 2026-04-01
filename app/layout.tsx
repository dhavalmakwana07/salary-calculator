import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://salary.perplexify.in"),
  title: "CTC to In-Hand Salary Calculator India FY 2025-26 | Free Online Tool",
  description:
    "Calculate your in-hand salary from CTC instantly. Includes PF, gratuity, professional tax, income tax in both old and new regimes. Free, no signup. Accurate for FY 2025-26.",
  keywords: [
    "ctc to in hand salary calculator",
    "salary calculator india",
    "take home salary calculator",
    "ctc calculator",
    "in hand salary from ctc",
    "salary breakup calculator india",
    "new tax regime calculator"
  ],
  alternates: {
    canonical: "https://salary.perplexify.in"
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
