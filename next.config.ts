import type { NextConfig } from "next";

// Build mode: 'standalone' (servidor Node) ou 'export' (ficheiros estáticos portáteis)
// O default é 'standalone' para manter compatibilidade com o servidor de produção.
// Para gerar a versão portátil, corre: BUILD_MODE=export npm run build
const buildMode = process.env.BUILD_MODE || 'standalone';

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  output: buildMode === 'export' ? 'export' : 'standalone',
  // Para export estático: paths relativos permitem abrir via file://
  images: { unoptimized: true },
  allowedDevOrigins: [
    '.space.chatglm.site',
    '.space-z.ai',
    'localhost',
    '127.0.0.1',
    '0.0.0.0',
    '21.0.11.224',
    'preview-',
    'chat-',
  ],
};

// Configurações específicas do modo export (não são permitidas em standalone)
if (buildMode === 'export') {
  (nextConfig as any).trailingSlash = true;
  (nextConfig as any).skipTrailingSlashRedirect = true;
}

export default nextConfig;
