import { Plain } from "@/components/plain";
import { words } from "@/content/words";
import { meta, site, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/licences", words[lang].footer.licences, "Who is behind Baramasa and what a real launch needs.");
}
export default function Licences() {
  return (
    <Plain title="Licences" lead="Baramasa sells nothing today, so it holds no food licence. It says so here instead of showing a made-up number.">
      <h2>The business behind it</h2><p>Baramasa is designed and built by Ruruma. Business details are at <a href={site.studio}>ruruma.me</a>.</p>
      <h2>Before the first real jar is sold</h2>
      <ul>
        <li>An FSSAI licence for the marketplace, and a licence or registration for every kitchen, shown on its page.</li>
        <li>Labels with ingredients, allergens, net quantity, price, batch, dates and the green vegetarian mark.</li>
        <li>GST registration, and invoices for each order.</li>
        <li>A named grievance officer with a phone number and reply times.</li>
        <li>Consent records and deletion that meet India&rsquo;s data protection law.</li>
      </ul>
      <p>This list is a starting point, not legal advice. A food-law adviser should confirm it before launch.</p>
      <h2>Where names are protected</h2><p>Some foods here carry a Geographical Indication. The name may be used only for food from that place, made that way. Those product pages link to a source.</p>
    </Plain>
  );
}
