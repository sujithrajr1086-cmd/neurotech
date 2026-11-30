import type { Metadata } from "next";
import "./globals.css";
import "./light-theme.css";
import "./design-motion.css";
import "./reference-theme.css";
import "./typography.css";
import "./slate-theme.css";
import "./login-polish.css";
import "./portal.css";
import "./discovery.css";
import "./ivory-theme.css";
import "./brand-colors.css";

export const metadata: Metadata = {
  title: "NeuroTech Solutions | Practical Technology Training",
  description:
    "Build practical Python, Data Analytics, AI/ML and Aptitude skills with NeuroTech Solutions in Dindigul. Online training and guided projects for college students.",
  metadataBase: new URL(process.env.APP_URL || "https://www.neurotechlearning.com"),
  alternates: { canonical: "/" },
  openGraph: {
    title: "NeuroTech Solutions | Practical Skills. New Possibilities.",
    description:
      "Structured training, guided practice, and project-oriented learning for college students.",
    type: "website",
    images: [
      {
        url: "/neurotech-logo.png",
        width: 1254,
        height: 1254,
        alt: "NeuroTech Solutions",
      },
    ],
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/dm-sans-500.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/manrope-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "EducationalOrganization",
              name: "NeuroTech Solutions",
              url: process.env.APP_URL || "https://www.neurotechlearning.com",
              telephone: "+916385909630",
              email: "info.neurotechsolutions@gmail.com",
              address: {
                "@type": "PostalAddress",
                streetAddress:
                  "Thiruvalluvar Valagam, 356/4A3, Chinniahpuram, Seelapadi",
                addressLocality: "Dindigul",
                addressRegion: "Tamil Nadu",
                postalCode: "624004",
                addressCountry: "IN",
              },
            }),
          }}
        />
      </body>
    </html>
  );
}

