import Link from "next/link";
import { Plain } from "@/components/plain";
import { href, words } from "@/content/words";
import { meta, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/how", words[lang].footer.how, "Batches, freshness, delivery days and how a maker gets listed.");
}
export default async function How({ params }: LangParams) {
  const { lang } = await params;
  return (
    <Plain title="How it works" lead="You choose a batch before it is cooked. The kitchen cooks what was booked, and it leaves the next day.">
      <h2>Buying</h2>
      <ol>
        <li><strong>Set your pincode.</strong> Every date on the site is then the date for your door.</li>
        <li><strong>Pick a batch.</strong> Each one has a cooking day and a fixed number of jars. Booking opens 35 days ahead. Before that you can join the queue.</li>
        <li><strong>Pay within 15 minutes.</strong> Your jars are held while you do. If you leave, they go back on the shelf.</li>
        <li><strong>Follow it.</strong> Booked, cooked, packed, on the way, delivered. The order page has a private link and needs no account.</li>
      </ol>
      <h2>Freshness</h2>
      <p>Parcels leave the day after cooking and do not move on Sundays. We count the days to your pincode and check how much of the food&rsquo;s life is left. Under 30%, we will not sell it to that address.</p>
      <h2>Delivery charge</h2>
      <p>One charge per address, even when several kitchens cook for it: ₹50 nearby, ₹80 in the same part of the country, ₹140 further away. Free over ₹1,500 per address.</p>
      <h2>Prices</h2>
      <p>When a price drops, the old price we show is the lowest one from the 30 days before the drop. It is never raised first to make the drop look bigger.</p>
      <h2>How a maker would get listed</h2>
      <ol>
        <li>The kitchen shows its FSSAI licence or registration, and we look it up.</li>
        <li>We buy a jar without saying who we are and send one to a lab.</li>
        <li>Three people taste it. One of them grew up with that food.</li>
        <li>The maker sets the batch size, the cooking days and the price.</li>
        <li>First batch goes to a small group, whose reviews appear whether good or bad.</li>
      </ol>
      <p>This is the plan for a real launch. The kitchens you see today are samples and have not been through it.</p>
      <h2>Order of results</h2>
      <p>Best match first, then what is in season. Nobody can pay to be higher. <Link href={href(lang, "/help")}>More answers are in Help.</Link></p>
    </Plain>
  );
}
