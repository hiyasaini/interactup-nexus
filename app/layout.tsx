import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "@fontsource-variable/syne";
import "./globals.css";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { NavProgress } from "@/components/navigation/NavProgress";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SoundProvider } from "@/components/layout/SoundProvider";
import { FXLoader } from "@/components/fx/FXLoader";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "InteractUp — NEXUS · The Living Network", template: "%s · InteractUp NEXUS" },
  description:
    "InteractUp is a free student community for public speaking, wellness circles, peer learning and startups. Discover people. Connect ideas. Create impact.",
  openGraph: {
    title: "InteractUp — The future is not built alone",
    description: "Discover people. Connect ideas. Create impact.",
    type: "website",
    siteName: "InteractUp NEXUS",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#080B18", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh overflow-x-hidden">
        <SoundProvider>
          <FXLoader />
          <NavProgress />
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </SoundProvider>
      </body>
    </html>
  );
}
