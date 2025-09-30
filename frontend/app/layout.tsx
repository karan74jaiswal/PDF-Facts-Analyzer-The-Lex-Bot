import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PDF Facts Analyzer",
  description:
    "AI-powered document intelligence platform for extracting structured facts from PDF documents",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
