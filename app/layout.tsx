import { Host_Grotesk } from "next/font/google";
import "./globals.css";
import ServiceWorker from "./components/ServiceWorker";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { hero, projects } from "./content";
import { siteUrl } from "./site";

const host = Host_Grotesk({ subsets: ["latin"], variable: "--font-host" });

const title = `${hero.name} — Full Stack Engineer`;
const description =
  "Aman Adhikari is a full stack engineer in Bengaluru who builds products end to end. Projects include Cairn, Xplot, Meridian and Redline; work at SuperLaw, Cryptk, Ascendeum and Infosys.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: `%s | ${hero.name}` },
  description,
  applicationName: `${hero.name} portfolio`,
  authors: [{ name: hero.name }],
  creator: hero.name,
  keywords: [
    "Aman Adhikari",
    "full stack engineer",
    "software engineer",
    "Bengaluru",
    "React",
    "Next.js",
    "TypeScript",
    "Node.js",
    "portfolio",
    ...projects.map((p) => p.title),
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
  openGraph: {
    type: "website",
    url: "/",
    siteName: `${hero.name} portfolio`,
    title,
    description,
    locale: "en_US",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "A black cat in clouds, listening to music through earbuds" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.jpg"],
  },
  icons: {
    icon: [{ url: "/icon-64.jpg", sizes: "64x64", type: "image/jpeg" }],
    apple: [{ url: "/icon-180.jpg", sizes: "180x180", type: "image/jpeg" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f56bd",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: hero.name,
  jobTitle: hero.role,
  url: siteUrl,
  image: `${siteUrl}/me.jpg`,
  address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
  sameAs: hero.socials.map((s) => s.href),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={host.variable}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        {children}
        <ServiceWorker />
        <Analytics />
      </body>
    </html>
  );
}
