
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VisionFit-AI | AI Powered Fitness Tracking",
  description:
    "Train smarter with AI-powered exercise tracking, repetition counting, and fitness form analysis.",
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
