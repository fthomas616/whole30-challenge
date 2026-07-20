import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Whole30 Challenge",
    short_name: "Whole30",
    description: "Group Whole30 food challenge tracker",
    start_url: "/",
    display: "standalone",
    background_color: "#16a34a",
    theme_color: "#16a34a",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
