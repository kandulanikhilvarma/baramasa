"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Place } from "@/content/types";

export type Food = { name: string; href: string; lat: number; lon: number; from: string };
const X = (lon: number) => (lon - 68) * 20.4, Y = (lat: number) => (35.5 - lat) * 22;
const km = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const r = Math.PI / 180, h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return Math.round((12742 * Math.asin(Math.sqrt(h))) / 10) * 10;
};

/** The heading comes in as a child so it can sit beside the map, not above it. */
export function TasteMap({ places, foods, start, t, children }: { children: React.ReactNode; places: Place[]; foods: Food[]; start: string; t: { town: string; near: string; km: string } }) {
  const [on, setOn] = useState(places.find((p) => p.name === start) ?? places[0]);
  const id = useId();
  const near = foods.map((f) => ({ ...f, d: km(on, f) })).sort((a, b) => a.d - b.d).slice(0, 3);
  return (
    <div className="grid items-center gap-x-12 gap-y-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <div className="mb-9">{children}</div>
        <label className="label" htmlFor={id}>{t.town}</label>
        <select id={id} className="field max-w-80 text-ink" value={on.name} onChange={(e) => setOn(places.find((p) => p.name === e.target.value)!)}>
          {[...places].sort((a, b) => a.name.localeCompare(b.name)).map((p) => <option key={p.name}>{p.name}</option>)}
        </select>
        <div aria-live="polite" className="mt-7 min-h-56">
          <p className="font-serif text-[2.4rem] leading-tight">{on.name}</p>
          <p className="text-mint">{on.food}</p>
          <p className="mt-5 text-[0.95rem] text-mint">{t.near}</p>
          <ul className="mt-1">
            {near.map((f) => (
              <li key={f.href}><Link href={f.href} className="inline-flex min-h-11 items-center gap-2 underline decoration-haldi decoration-2 underline-offset-4 hover:decoration-4">{f.name}<span className="text-[0.95rem] text-mint">{f.d ? t.km.replace("{n}", f.d.toLocaleString("en-IN")).replace("{place}", f.from) : f.from}</span></Link></li>
            ))}
          </ul>
        </div>
      </div>
      <svg viewBox="-24 10 604 590" className="h-auto w-full overflow-visible" role="img" aria-label={`${on.name}: ${on.food}`}>
        {[...places].sort((a, b) => Number(a === on) - Number(b === on)).map((p) => {
          const active = p === on, crowded = !active && Math.hypot(X(p.lon) - X(on.lon), (Y(p.lat) - Y(on.lat)) * 2) < 130, [dx, dy, anchor] = p.label ?? [13, 5];
          return (
            <g key={p.name} onClick={() => setOn(p)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(p)} className="cursor-pointer">
              <circle cx={X(p.lon)} cy={Y(p.lat)} r="16" fill="transparent" />
              <circle cx={X(p.lon)} cy={Y(p.lat)} r={active ? 11 : p.label ? 7 : 5} fill={active ? "#F4B70A" : "#8FBF9C"} />
              {((p.label && !crowded) || active) && <text x={X(p.lon) + dx} y={Y(p.lat) + dy} textAnchor={anchor ?? "start"} className={`fill-[#EFF6EC] font-medium [paint-order:stroke] [stroke-width:5] stroke-leaf max-md:text-[22px] md:text-[15px] ${p.label && !active ? "" : "font-bold"}`}>{p.name}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
