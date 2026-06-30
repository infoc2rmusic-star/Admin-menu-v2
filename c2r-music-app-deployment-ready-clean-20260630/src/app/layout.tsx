import type { Metadata } from "next";
import { appUrl } from "@/lib/deployment";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: { default: "C2R Music / Admin Platform", template: "%s | C2R Music" },
  description: "C2R Music artist, release, rights, distribution, royalty, and team operations.",
  icons: {
    icon: "/brand/c2r-neon-sign-logo.png",
    apple: "/brand/c2r-neon-sign-logo.png",
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{const t=localStorage.getItem('c2r-theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}catch(e){document.documentElement.dataset.theme='dark'}` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
