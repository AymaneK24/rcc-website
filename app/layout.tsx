import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const description =
  "Root Cause Console is an open-source, self-hosted AI SRE agent. It watches your monitoring, investigates incidents with read-only tools, and checks every answer against your data.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Root Cause Console", template: "%s | Root Cause Console" },
  description,
  applicationName: "Root Cause Console",
  keywords: ["AI SRE agent", "root cause analysis", "incident response", "Prometheus", "Loki", "Kubernetes", "open source", "self-hosted", "observability"],
  authors: [{ name: "Aymane KENBOUCH", url: "https://github.com/AymaneK24" }],
  alternates: { canonical: "/" },
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Root Cause Console",
    title: "Root Cause Console: the open-source AI SRE agent",
    description,
  },
  twitter: { card: "summary", title: "Root Cause Console", description },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#141518" },
    { media: "(prefers-color-scheme: light)", color: "#ecedf0" },
  ],
};

// Applies the saved theme before first paint, so there's no flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem('rcc-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Schibsted+Grotesk:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
