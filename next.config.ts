import type { NextConfig } from "next";

// Cache Components fica desligado no MVP: todas as telas dependem do login
// (cookies do Supabase), então renderização dinâmica é o caminho mais simples.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
