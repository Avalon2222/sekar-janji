import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { LangProvider } from "@/components/LangProvider";
import { site } from "@/data/site";
import "./globals.css";
import "./film.css";
import "./sections.css";

const sans = localFont({ src: "../fonts/jost.woff2", variable: "--font-sans", weight: "100 900", display: "swap" });
const display = localFont({
  src: [
    { path: "../fonts/bodoni.woff2", weight: "400 900", style: "normal" },
    { path: "../fonts/bodoni-italic.woff2", weight: "400 900", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
});
const script = localFont({ src: "../fonts/pinyon.woff2", variable: "--font-script", weight: "400", display: "swap" });

const url =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const title = `${site.name} · Wedding planner & organizer di Jimbaran, Bali`;
const description =
  "Proyek konsep website wedding organizer: adegan scroll dari pintu studio di Jimbaran sampai janji di tebing Uluwatu saat matahari terbenam. Ada kalkulator budget, cek tanggal dengan jam matahari terbenam, rencana persiapan, pelacak, dan asisten tanya jawab. Nama dan data di dalamnya hanya contoh.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: title, template: `%s · ${site.name}` },
  description,
  applicationName: site.name,
  // Safari di iPhone tidak perlu mengubah nomor, tanggal, dan alamat jadi tautan.
  formatDetection: { telephone: false, date: false, address: false, email: false },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title,
    description,
    url: "/",
    locale: "id_ID",
    alternateLocale: ["en_US"],
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: title }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
  // Selama masih demo, mesin pencari diminta tidak mengindeks.
  robots: site.official ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#15100d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning className={`${sans.variable} ${display.variable} ${script.variable}`}>
      <head>
        {/* Menandai bahwa JavaScript aktif. Tata letak adegan sendiri tidak bergantung pada kelas ini. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <noscript>
          <style>{".film{height:auto!important}.film-stage{display:none!important}.film-flat{display:block!important}"}</style>
        </noscript>
      </head>
      <body>
        <LangProvider>
          <a className="skip" href="#tentang">
            Lewati ke isi
          </a>
          {children}
        </LangProvider>
      </body>
    </html>
  );
}
