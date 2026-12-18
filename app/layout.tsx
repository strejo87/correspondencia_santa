import type { Metadata } from "next";
import { Caveat, Nunito, Playfair_Display } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-nunito",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-caveat",
});

export const metadata: Metadata = {
  title: "Correo de Santa • Expreso del Polo Norte",
  description:
    "Correo de Santa Claus con Expreso del Polo Norte, respuestas generadas con Gemini/Vertex AI y cartas recientes en Cloud Firestore.",
  openGraph: {
    title: "Correo de Santa • Expreso del Polo Norte",
    description:
      "Correo de Santa Claus con Expreso del Polo Norte, respuestas generadas con Gemini/Vertex AI y cartas recientes en Cloud Firestore.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${nunito.variable} ${playfair.variable} ${caveat.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
