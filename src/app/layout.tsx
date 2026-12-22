import type { Metadata } from "next";
import { Anton, Inter, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/data/site";
import { SmoothScroll } from "@/components/SmoothScroll";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-anton",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  weight: ["500", "600", "700"],
  subsets: ["tamil"],
  variable: "--font-tamil",
  display: "swap",
});

const SEO_TITLE =
  "Sivasakthi Hair and Beauty Salon | Men’s Grooming in Pandian Nagar";
const SEO_DESCRIPTION =
  "Men’s grooming salon in Pandian Nagar, Rosalpatti offering haircuts, beard grooming, hair care, and style consultations.";

export const metadata: Metadata = {
  title: SEO_TITLE,
  description: SEO_DESCRIPTION,
  openGraph: {
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    type: "website",
    locale: "en_IN",
    siteName: siteConfig.brand,
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${inter.variable} ${notoTamil.variable}`}
    >
      <body className="antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-[#0E0D0C] focus:text-[#F7F7F2] focus:px-4 focus:py-3 focus:text-sm"
        >
          Skip to content
        </a>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
