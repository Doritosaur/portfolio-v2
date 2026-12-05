// Set NEXT_PUBLIC_SITE_URL to the real domain; on Vercel the production URL is used automatically.
// An empty value is ignored, and trailing slashes are dropped so paths never get a double slash.
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");
