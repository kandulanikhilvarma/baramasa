"use client";

import { useState } from "react";

export function ShelfMaker({ base, foods }: { base: string; foods: { slug: string; name: string }[] }) {
  const [on, setOn] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const link = `${base}?of=${on.join(".")}`;
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {foods.map((f) => (
          <button key={f.slug} type="button" className="chip bg-paper" aria-pressed={on.includes(f.slug)} disabled={!on.includes(f.slug) && on.length >= 6} onClick={() => { setCopied(false); setOn((x) => (x.includes(f.slug) ? x.filter((s) => s !== f.slug) : [...x, f.slug])); }}>{f.name}</button>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3" hidden={!on.length}>
        <a className="btn btn-dark" href={`https://wa.me/?text=${encodeURIComponent(link)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        <button type="button" className="btn btn-line" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? "Link copied" : "Copy the link"}</button>
      </div>
    </div>
  );
}
