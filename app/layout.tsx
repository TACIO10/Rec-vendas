import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CarinhoZap — Recuperação de carrinhos abandonados",
  description: "Organize contatos, envie mensagens de recuperação pelo WhatsApp e acompanhe cada atendimento.",
  openGraph: {
    title: "CarinhoZap — Recupere vendas",
    description: "Um cliente de cada vez.",
    images: ["https://carinhozap-brasil.taciojoga10.chatgpt.site/og.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "CarinhoZap — Recupere vendas",
    description: "Um cliente de cada vez.",
    images: ["https://carinhozap-brasil.taciojoga10.chatgpt.site/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={geist.variable}>{children}</body>
    </html>
  );
}
