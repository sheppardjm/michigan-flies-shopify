import type { Metadata } from "next";
import { Archivo, Martian_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { TooltipProvider } from "@/components/ui/tooltip";

// Each font registers its @font-face under its own family name; globals.css references those names literally.
// Both are variable with a width axis: Archivo runs from regular text to the wide capitals of the name and titles,
// and Martian Mono is narrowed for measured numbers.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-archivo" });
const martian = Martian_Mono({ subsets: ["latin"], axes: ["wdth"], display: "swap", variable: "--font-martian" });

/**
 * Absolute base for canonical and preview URLs. Follows the Vercel production
 * host until michiganflies.com is attached as the production domain, at which
 * point VERCEL_PROJECT_PRODUCTION_URL becomes that domain on its own.
 */
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://michiganflies.com");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Michigan Flies: Hand-tied flies for the Great Lakes State salmon and steelhead rivers",
    template: "%s · Michigan Flies",
  },
  description:
    "Find the right fly for any Michigan river on any date. Hatch windows, egg drops, and forage tuned to the river's region, water temperature, and growing degree days. Hand-tied flies for trout, steelhead, and salmon.",
  // Link previews (iMessage, Slack, social) read these before the page title.
  openGraph: {
    type: "website",
    siteName: "Michigan Flies",
    title: "Michigan Flies: Hand-tied flies for the Great Lakes State salmon and steelhead rivers",
    description:
      "Find the right fly for any Michigan river on any date. Hatch windows, egg drops, and forage tuned to the river's region, water temperature, and growing degree days.",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Michigan Flies: Hand-tied flies for the Great Lakes State salmon and steelhead rivers",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${martian.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground font-sans">
        <TooltipProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </TooltipProvider>
        <Analytics />
      </body>
    </html>
  );
}
