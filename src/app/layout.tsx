import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Draw • Thitiphon",
  description: "A web-based notebook workspace with cloud synchronization. Create, organize, and collaborate on digital notebooks with seamless cloud backup.",
  keywords: ["notebook", "tldraw", "digital workspace", "cloud sync", "collaboration"],
  authors: [{ name: "Thitiphon" }],
  viewport: "width=device-width, initial-scale=1",
  robots: "index, follow",
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: "Draw • Thitiphon",
    description: "A web-based notebook workspace with cloud synchronization",
    url: "https://draw.thitiphon.me",
    siteName: "Draw • Thitiphon",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Draw • Thitiphon",
    description: "A web-based notebook workspace with cloud synchronization",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://seed.line.me" />
        <link rel="stylesheet" href="https://seed.line.me/index_th.css" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased font-line-seed`}
        style={{ fontFamily: 'LINESeedSansTH, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
