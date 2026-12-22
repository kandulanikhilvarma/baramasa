"use client";

import Link from "next/link";
import { useState } from "react";
import type { Item } from "@/lib/order-schema";
import { addItem } from "@/lib/store";

export function AddButton({ item, label, done, go, cartHref }: { item: Item; label: string; done: string; go: string; cartHref: string }) {
  const [added, setAdded] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4">
      <button type="button" className="btn btn-dark" onClick={() => { addItem(item); setAdded(true); }}>{label}</button>
      <span role="status">{added && <>{done}. <Link href={cartHref} className="link inline-flex min-h-11 items-center">{go}</Link></>}</span>
    </span>
  );
}
