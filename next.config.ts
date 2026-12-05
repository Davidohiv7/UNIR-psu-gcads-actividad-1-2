import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Genera .next/standalone: un servidor Node mínimo con solo las dependencias que usa la app,
  // para una imagen Docker pequeña (hito 9).
  output: "standalone",
};

export default nextConfig;
