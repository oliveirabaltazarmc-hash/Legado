import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  output: 'standalone',
  allowedDevOrigins: [
    '.space.chatglm.site',
    '.space-z.ai',
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '21.0.11.224',
  '.space.chatglm.site',
  'preview-',
  'chat-',
  '.space-z.ai',
  'localhost',
  '127.0.0.1',
  ],
};

export default nextConfig;
