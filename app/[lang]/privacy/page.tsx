import { Plain } from "@/components/plain";
import { words } from "@/content/words";
import { meta, site, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/privacy", words[lang].footer.privacy, "What is kept, for how long, and what never is.");
}
export default function Privacy() {
  return (
    <Plain title="Privacy" lead="No ads, no trackers and no analytics. Here is everything that is kept.">
      <h2>On your phone</h2><p>Your pincode, your cart, and the first names and pincodes of people you add gifts for. Clear your browser data and they are gone.</p>
      <h2>On our server</h2>
      <ul>
        <li><strong>Orders:</strong> the name, phone, address and card text you type.</li>
        <li><strong>Chats:</strong> what you write, and the answer.</li>
        <li><strong>Queues and season messages:</strong> the phone number or email you leave. In this preview nobody writes to it.</li>
        <li><strong>Passkeys:</strong> the name you choose and a public key. Your fingerprint or face never leaves your phone.</li>
        <li><strong>Reviews:</strong> the name and words you choose to publish.</li>
      </ul>
      <p>Orders, chats and contacts are cleared once they are seven days old, and accounts once they are thirty. The clean-up runs each time someone places an order, so on a quiet day it can be a little late.</p>
      <h2>Limits on use</h2><p>To stop flooding, we keep a scrambled code made from your internet address for a day. It cannot be turned back into the address without a secret key, and it changes daily.</p>
      <h2>Speaking instead of typing</h2><p>The microphone button uses your browser&rsquo;s own speech service. Some browsers send the sound to their maker, such as Google, to turn it into text. We receive only the text.</p>
      <h2>Automatic answers</h2><p>Chat answers come from our own catalogue. If the owner connects an outside language service, the words of a message we could not read are sent to it, without your name, number or address.</p>
      <h2>Where it is</h2><p>The site runs on Vercel and the database on Neon, both in Singapore.</p>
      <h2>Ask for removal</h2><p>Delete an account yourself from your page. For anything else, write to Ruruma through <a href={site.studio}>ruruma.me</a>.</p>
    </Plain>
  );
}
