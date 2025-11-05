import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI YouTube Automation",
  description: "Automated YouTube video creation workflow",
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
