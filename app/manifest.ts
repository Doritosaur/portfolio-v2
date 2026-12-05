import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aman Adhikari — Full Stack Engineer",
    short_name: "Aman Adhikari",
    start_url: "/",
    display: "standalone",
    background_color: "#0f56bd",
    theme_color: "#0f56bd",
    icons: [
      { src: "/icon-192.jpg", sizes: "192x192", type: "image/jpeg" },
      { src: "/icon-512.jpg", sizes: "512x512", type: "image/jpeg" },
    ],
  };
}
