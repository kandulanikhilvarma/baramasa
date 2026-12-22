import Link from "next/link";
import { Plain } from "@/components/plain";
import { href, words } from "@/content/words";
import { meta, site, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/help", words[lang].footer.help, "Orders, delivery, diet, gifts and accounts.");
}
export default async function Help({ params }: LangParams) {
  const { lang } = await params;
  return (
    <Plain title="Help" lead="Short answers. If yours is missing, ask in the chat and choose a person.">
      <h2>Is this shop real?</h2><p>The site works from end to end. The kitchens, batches and events are samples, payment is a test, and nothing is shipped.</p>
      <h2>Why can&rsquo;t I buy mango pickle in December?</h2><p>Because the mangoes are not ready. Join the queue on its page and you will be told when booking opens.</p>
      <h2>What do the diet labels mean?</h2>
      <ul><li><strong>Sattvic:</strong> no onion and no garlic.</li><li><strong>Jain:</strong> also no roots grown underground.</li><li><strong>Ekadashi and vrat:</strong> no grains, no pulses and none of the usual fasting-day exclusions. Family customs differ, so read the ingredients.</li><li><strong>No dairy:</strong> no milk, ghee, curd or butter.</li></ul><p>Everything here is vegetarian and has no egg.</p>
      <h2>I have an allergy</h2><p>Each jar lists what it contains. Small kitchens use the same pans for many foods, so treat the list as what went in, not as a promise that nothing else touched it.</p>
      <h2>Can I send gifts to several people?</h2><p>Yes. <Link href={href(lang, "/gifts")}>The gift page</Link> makes one parcel per person with their own card, in six languages, and can leave the price out.</p>
      <h2>I lost my order link</h2><p>If you were signed in with a passkey, it is on <Link href={href(lang, "/you")}>your page</Link>. If not, we cannot find it for you: the link is the only key.</p>
      <h2>Can I cancel?</h2><p>In a real launch, yes, in full until the day before cooking. In this preview, just leave it. Orders are deleted after seven days.</p>
      <h2>Who do I write to?</h2><p>Baramasa is made by Ruruma. Contact details are at <a href={site.studio}>ruruma.me</a>.</p>
    </Plain>
  );
}
