import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  manifest: "/site.webmanifest",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Root Cause Console",
    title: "Root Cause Console: the open-source AI SRE agent",
    description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Root Cause Console: ask why it broke and get the evidence" }],
  },
  twitter: { card: "summary_large_image", title: "Root Cause Console", description, images: ["/og.png"] },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

// Applies the saved theme before first paint, so there's no flash of the wrong theme.
const themeScript = `try{var t=localStorage.getItem('rcc-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Self-hosted Mona Sans (SIL OFL 1.1), declared in globals.css with font-display: swap.
  preload("/fonts/MonaSans-Variable.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
