import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { ThemeScript } from "@/components/shell/theme-script";
import { getPortfolio } from "@/lib/portfolio";
import "./globals.css";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: "Pulse – Partner Health Dashboard", template: "%s · Pulse" },
  description:
    "Partner health, renewals and churn alerts for a card-issuing platform. Demo – simulated data.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#131315" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const portfolio = await getPortfolio();
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        <AppShell alertCount={portfolio.kpis.activeAlerts}>{children}</AppShell>
      </body>
    </html>
  );
}
