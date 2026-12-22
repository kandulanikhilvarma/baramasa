import type { ReactNode } from "react";

/** A page of plain words. */
export const Plain = ({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) => (
  <div className="wrap max-w-4xl pt-[clamp(4.5rem,8vw,7rem)] pb-24" lang="en">
    <h1>{title}</h1>
    {lead && <p className="mt-4 max-w-[58ch] text-[1.2rem] text-soft">{lead}</p>}
    <div className="prose mt-10">{children}</div>
  </div>
);
