
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "France Transfer | Private Airport Transfers & Tours",
  description:
    "Private airport transfers, chauffeur services and travel experiences in France.",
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
