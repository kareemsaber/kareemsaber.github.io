import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@/styles/site.css";
import { Footer, Header } from "@/components/site-chrome";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Karim Saber | Software Engineer", template: "%s | Karim Saber" },
  description: "Software engineering across aviation technology, GIS, applied AI, engineering automation and full-stack enterprise systems.",
  icons: { icon: "/branding/mark.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('portfolio-theme')==='dark'?'dark':'light'}catch{}" }} /></head>
      <body><Header />{children}<Footer /></body>
    </html>
  );
}
