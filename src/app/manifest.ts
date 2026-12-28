import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SIGE – Sistema Integrado de Gestão Esportiva",
    short_name: "SIGE",
    description:
      "Projetos de viagem e competição, despesas e centros de custo do esporte do CMP.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#0b5c3d",
    theme_color: "#0b5c3d",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
