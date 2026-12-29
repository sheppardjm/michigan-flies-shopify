import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Open Graph card reads its fonts and the logo from disk at render time.
  outputFileTracingIncludes: {
    "/opengraph-image": ["./src/assets/fonts/*.ttf", "./public/brand/oxbow-badge.svg"],
  },
  images: {
    // AVIF first, WebP for browsers without it.
    formats: ["image/avif", "image/webp"],
    // Vercel keys local images by content, so a replaced photo still updates on deploy.
    // Dev keeps a short life so a photo swapped under the same filename shows up.
    minimumCacheTTL: process.env.NODE_ENV === "production" ? 2678400 : 60,
    remotePatterns: [
      { protocol: "https", hostname: "cdn.shopify.com" },
      // iNaturalist open-data bucket serves only CC-licensed photos.
      { protocol: "https", hostname: "inaturalist-open-data.s3.amazonaws.com" },
      { protocol: "https", hostname: "static.inaturalist.org" },
      // Reference fly photos (Creative Commons) from Wikimedia Commons and Flickr via Openverse.
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
      { protocol: "https", hostname: "live.staticflickr.com" },
      { protocol: "https", hostname: "api.openverse.org" },
    ],
  },
  async redirects() {
    return [
      // Dropped December 2026: the same jig as the plain marabou jig.
      { source: "/flies/big-sable-marabou", destination: "/flies/marabou-jig", permanent: true },
      {
        source: "/:path*",
        has: [{ type: "host", value: "michiganflys.com" }],
        destination: "https://michiganflies.com/:path*",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.michiganflys.com" }],
        destination: "https://michiganflies.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
