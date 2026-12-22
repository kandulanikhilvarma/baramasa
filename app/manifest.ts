import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Baramasa", short_name: "Baramasa", description: "Food from small Indian kitchens, in its month", start_url: "/", display: "standalone", background_color: "#f2f4ef", theme_color: "#3a1210", icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }] };
}
