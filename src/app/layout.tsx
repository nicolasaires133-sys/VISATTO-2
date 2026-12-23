import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND, TAGLINE } from "@/lib/format";
import { siteUrl } from "@/lib/site";
import InstallCatcher from "@/components/InstallCatcher";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  openGraph: { type: "website", locale: "pt_BR", siteName: BRAND, images: [{ url: "/landing/previa.jpg", width: 1200, height: 630, alt: "Cardápio digital com pratos em 3D na mesa do cliente" }] },
  twitter: { card: "summary_large_image" },
  title: `${BRAND} — ${TAGLINE}`,
  appleWebApp: { capable: true, title: "Visatto", statusBarStyle: "default" },
  icons: { apple: "/icones/apple-touch-icon.png" },
  description: "Cardápio digital em que o cliente vê o prato na mesa, em tamanho real, pela câmera do celular, e faz o pedido direto pelo celular. Os pratos em 3D são feitos pela nossa equipe. Sem baixar aplicativo.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#efefeb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh font-sans antialiased">
        <InstallCatcher />
        {children}
      </body>
    </html>
  );
}
