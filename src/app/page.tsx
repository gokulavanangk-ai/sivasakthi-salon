import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Ticker } from "@/components/Ticker";
import { About } from "@/components/About";
import { Services } from "@/components/Services";
import { Gallery } from "@/components/Gallery";
import { Faq } from "@/components/Faq";
import { Contact } from "@/components/Contact";
import { BigCta } from "@/components/BigCta";
import { Footer } from "@/components/Footer";
import { readContent } from "@/lib/content-store";
import { SiteContentProvider } from "@/context/SiteContentContext";

export const dynamic = "force-dynamic";

export default async function Home() {
  const content = await readContent();
  return (
    <SiteContentProvider initialContent={content}>
      <Header />
      <main id="main-content">
        <Hero banner={content.hero} />
        <Ticker />
        <About />
        <Services />
        <Gallery />
        <Faq />
        <Contact />
        <BigCta />
      </main>
      <Footer />
    </SiteContentProvider>
  );
}
