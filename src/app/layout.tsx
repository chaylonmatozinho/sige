import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/sw-register";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: { default: "SIGE", template: "%s · SIGE" },
  description: "Sistema Integrado de Gestão Esportiva do Círculo Militar do Paraná",
  appleWebApp: { capable: true, title: "SIGE", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#0b5c3d",
  width: "device-width",
  initialScale: 1,
  // Deixa a barra de baixo encostar na borda em celulares sem botão.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-100 text-slate-900">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
