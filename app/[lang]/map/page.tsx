import { TasteMap } from "@/components/map";
import { places } from "@/content/places";
import { words } from "@/content/words";
import { meta, type LangParams } from "@/lib/site";
import { foodsFor, mapWords } from "@/lib/view";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/map", words[lang].nav.map, words[lang].home.mapSub);
}
export default async function MapPage({ params }: LangParams) {
  const { lang } = await params, t = words[lang].home;
  return (
    <div className="on-dark bg-leaf text-[#EFF6EC]">
      <div className="wrap pt-[clamp(4.5rem,8vw,7rem)] pb-24">
        <TasteMap places={places} foods={foodsFor(lang)} start="Guntur" t={mapWords[lang]}>
          <h1 className="max-w-[14ch]">{t.map}</h1>
          <p className="mt-4 max-w-[46ch] text-mint">{t.mapSub}</p>
        </TasteMap>
      </div>
    </div>
  );
}
