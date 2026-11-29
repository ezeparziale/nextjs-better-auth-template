import type { MetadataRoute } from "next"
import { publicPaths, siteUrl } from "@/lib/site"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
      allow: publicPaths.map((path) => (path === "/" ? "/$" : path)),
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
