import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Montserrat } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-montserrat",
});

export const metadata: Metadata = {
  title: "GEOVINCE LIFE CO. | GeoVince Distribution — Cinéma Africain & Programmes Internationaux",
  description:
    "Catalogue professionnel de distribution audiovisuelle à Abidjan : plus de 500 heures de films, séries, documentaires et animations en VF et VOST pour chaînes TV, VOD/SVOD et FAST.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${jakarta.variable} ${montserrat.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-[#07070A] text-zinc-100 font-sans selection:bg-rose-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
