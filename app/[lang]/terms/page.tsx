import { Plain } from "@/components/plain";
import { words } from "@/content/words";
import { meta, site, type LangParams } from "@/lib/site";

export async function generateMetadata({ params }: LangParams) {
  const { lang } = await params;
  return meta(lang, "/terms", words[lang].footer.terms, "What this preview is and is not.");
}
export default function Terms() {
  return (
    <Plain title="Terms" lead="This is a working preview, not a shop that is open for business.">
      <h2>No sale happens</h2><p>Placing an order here does not create a contract. No money is taken, no food is cooked and nothing is delivered.</p>
      <h2>The makers are samples</h2><p>Kitchens, batch sizes, events and prices were written to show how the shop works. The foods and the regions they come from are real.</p>
      <h2>Please be kind to it</h2><p>Use made-up names and addresses. Do not try to break it, flood it, or post anything hurtful in a review. Reviews are read by a person before they show.</p>
      <h2>Food information</h2><p>Diet labels and storage times are general guidance. They are not medical advice.</p>
      <h2>Code and pictures</h2><p>The <a href={site.repo}>source code</a> is under the Apache License 2.0. The jar pictures were modelled for this project and may be reused with a credit.</p>
      <h2>Who runs it</h2><p>Baramasa is designed and built by <a href={site.studio}>Ruruma</a>.</p>
    </Plain>
  );
}
