export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/dashboard" },
    sitemap: "https://smart-lab-drab.vercel.app/sitemap.xml",
  };
}
