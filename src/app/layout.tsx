import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Manrope,
  Pinyon_Script,
} from "next/font/google";
import "./globals.css";
import WhatsAppFloat from "@/components/WhatsAppFloat";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const sans = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-manrope",
});

const script = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-pinyon",
});

export const metadata: Metadata = {
  title: {
    default: "Santtoos Nails · Beleza em cada detalhe",
    template: "%s · Santtoos Nails",
  },
  description:
    "Espaço de beleza especializado em manicure, pedicure, esmaltação em gel, alongamento e nail art. Agende seu horário online ou pelo WhatsApp.",
  keywords: [
    "manicure",
    "nail",
    "alongamento de unhas",
    "esmaltação em gel",
    "nail art",
    "agendamento online",
  ],
  openGraph: {
    title: "Santtoos Nails · Beleza em cada detalhe",
    description:
      "Seu momento de cuidado com unhas impecáveis. Agende online em minutos.",
    type: "website",
    locale: "pt_BR",
  },
};

export const viewport: Viewport = {
  themeColor: "#fcf9f5",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let whatsapp = "";
  try {
    const { getSettingsSafe } = await import("@/lib/db-helpers");
    const s = await getSettingsSafe();
    whatsapp = s?.whatsapp ?? "";
  } catch {
    whatsapp = "";
  }

  return (
    <html lang="pt-BR">
      <body
        className={`${serif.variable} ${sans.variable} ${script.variable} font-sans`}
      >
        {children}
        {whatsapp && <WhatsAppFloat number={whatsapp} />}
      </body>
    </html>
  );
}

