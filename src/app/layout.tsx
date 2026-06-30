import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "@/presentation/styles/globals.css";
import { Providers } from "@/presentation/components/theme/providers";
import { ErrorBoundary } from "@/presentation/components/error-boundary";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LastMinute AI - Proactive Plan & Prepare",
  description: "Help users never miss commitments by proactively planning and preparing instead of just sending reminders.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ErrorBoundary>
          <Providers>{children}</Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}
