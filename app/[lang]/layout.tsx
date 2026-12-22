import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/chrome";
import { langs, type Lang } from "@/content/types";
import { words } from "@/content/words";
import { site } from "@/lib/site";
import "../globals.css";

const playfair = localFont({ src: "../fonts/playfair.woff2", weight: "370", variable: "--font-playfair", adjustFontFallback: "Times New Roman" });
const anek = localFont({ src: "../fonts/anek.woff2", weight: "400 700", variable: "--font-anek" });

// Not dynamicParams = false: with it, a page whose stock tag has expired answers 404 instead of being built again.
export const generateStaticParams = () => langs.map((lang) => ({ lang }));
export const metadata: Metadata = { metadataBase: new URL(site.url), title: { default: "Baramasa: food from small Indian kitchens, in its month", template: "%s | Baramasa" }, applicationName: "Baramasa" };
export const viewport: Viewport = { themeColor: "#3a1210" };

export default async function Layout({ children, params }: LayoutProps<"/[lang]">) {
  const lang = (await params).lang as Lang;
  if (!langs.includes(lang)) notFound();
  return (
    <html lang={lang} className={`${playfair.variable} ${anek.variable}`}>
      <body>
        <a href="#main" className="skip btn">{words[lang].skip}</a>
        <Header lang={lang} />
        <main id="main" tabIndex={-1} className="outline-none">{children}</main>
        <Footer lang={lang} />
      </body>
    </html>
  );
}
