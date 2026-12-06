import type { Metadata, Viewport } from "next";
import { Caveat, DM_Sans, Fraunces, Parisienne } from "next/font/google";
import { SoundProvider } from "@/components/shared/SoundProvider";
import { ClosedGate, ClosingBanner } from "@/components/shared/SeasonNotices";
import { SiteFooter } from "@/components/shared/SiteFooter";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["SOFT", "opsz"] });
const dmSans = DM_Sans({ variable: "--font-dm-sans", subsets: ["latin"] });
const parisienne = Parisienne({ variable: "--font-parisienne", subsets: ["latin"], weight: "400" });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Santa Photobooth — Christmas photo strips together", template: "%s · Santa Photobooth" },
  description:
    "A Christmas photobooth for couples, friends and families — pose together live, take turns from anywhere, or share one camera, and print a festive photo strip.",
  applicationName: "Santa Photobooth",
  authors: [{ name: "Karan Patel NZ" }],
  creator: "Karan Patel NZ",
  publisher: "Karan Patel NZ",
  other: { copyright: "© 2026 Karan Patel NZ. All rights reserved." },
};

export const viewport: Viewport = {
  themeColor: "#0f3d2e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${dmSans.variable} ${parisienne.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="paper min-h-full flex flex-col">
        <ClosingBanner />
        <SoundProvider>
          <ClosedGate>{children}</ClosedGate>
        </SoundProvider>
        <SiteFooter />
      </body>
    </html>
  );
}
