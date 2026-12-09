import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { AppShell, SIDEBAR_COOKIE } from "@/components/shell/app-shell";
import { getShellData } from "@/components/shell/shell-data";
import { ThemeScript } from "@/components/shell/theme-script";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: { default: "Pulse – Account Manager workspace", template: "%s · Pulse" },
  description:
    "My Day, tasks, renewals and partner health for account managers at a card-issuing platform. Demo – simulated data.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [data, store] = await Promise.all([getShellData(), cookies()]);
  const collapsed = store.get(SIDEBAR_COOKIE)?.value === "collapsed";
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
        <AppShell data={data} defaultCollapsed={collapsed}>
          {children}
        </AppShell>
        <Toaster />
      </body>
    </html>
  );
}
