import { Plain } from "@/components/plain";
import { FESTIVAL_SOURCE } from "@/content/festivals";
import { words } from "@/content/words";
import { meta, site, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/credits", words[lang].footer.credits, "Pictures, letters, dates and code.");
}
export default function Credits() {
  return (
    <Plain title="Credits">
      <h2>Pictures</h2><p>Every jar is a 3D model made in Blender for this site. The food inside is modelled too. There are no stock photos and no photos of real kitchens. The model files are in the <a href={site.repo}>source code</a>.</p>
      <h2>Film</h2><p>The voice is made by a computer with <a href="https://huggingface.co/hexgrad/Kokoro-82M">Kokoro-82M</a>, under the Apache License 2.0. The music and sounds were made in code for this film.</p>
      <h2>Letters</h2><p>Playfair, Anek and Tiro, all under the SIL Open Font License.</p>
      <h2>Dates</h2><p>Festival and Ekadashi dates come from <a href={FESTIVAL_SOURCE}>Templepedia</a>. Regional calendars can differ by a day.</p>
      <h2>Money</h2><p>Estimates in other currencies use European Central Bank rates through <a href="https://frankfurter.dev">Frankfurter</a>.</p>
      <h2>Name</h2><p>Baramasa comes from <i>barahmasa</i>, songs from north India that walk through the twelve months of the year.</p>
    </Plain>
  );
}
