import type { Product } from "@/content/types";

/** The edge where glaze meets clay on a pickle jar. It joins dark to light across the site. */
export const Drip = ({ className = "" }: { className?: string }) => (
  <svg className={`drip ${className}`} viewBox="0 0 1200 56" preserveAspectRatio="none" aria-hidden="true">
    <path fill="currentColor" d="M0 0h1200v24c-96-10-150 14-236 26s-140 4-232-22-142-18-240 0-150 26-250 10S96 14 0 30z" />
  </svg>
);

export const Jar = ({ slug, alt = "", eager = false, sizes = "(max-width: 48rem) 45vw, 300px", className = "" }: { slug: string; alt?: string; eager?: boolean; sizes?: string; className?: string }) => (
  <img
    src={`/jars/${slug}-640.webp`} srcSet={`/jars/${slug}-320.webp 320w, /jars/${slug}-640.webp 640w`} sizes={sizes} width={640} height={640} alt={alt}
    loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={className}
  />
);

export const Veg = ({ label }: { label: string }) => <span className="veg" role="img" aria-label={label} />;

export const Heat = ({ p, label }: { p: Pick<Product, "heat">; label: string }) => (
  <span role="img" aria-label={label} className="inline-flex gap-1 align-middle">
    {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`h-3 w-3 rounded-full ${n <= p.heat ? "bg-chilli" : "shadow-[inset_0_0_0_1.5px_#8c7b74]"}`} />)}
  </span>
);
