import { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://babymart.reactbd.com";
  const currentDate = new Date();

  // Static pages
  const staticRoutes = [
    "",
    "/shop",
    "/about",
    "/account",
    "/help",
    "/privacy",
    "/terms",
    "/returns",
    "/track-order",
    "/testimonials",
    "/wishlist",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: currentDate,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  // Dynamic product pages (you can fetch from API in production)
  // Example structure - you should fetch real product slugs from your API
  type ProductRoute = { slug: string; lastModified: Date };
  const productRoutes: ProductRoute[] = [];

  const productRouteEntries = productRoutes.map((product) => ({
    url: `${baseUrl}/product/${product.slug}`,
    lastModified: product.lastModified,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRouteEntries];
}
