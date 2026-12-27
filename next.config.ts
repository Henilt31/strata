import type { NextConfig } from 'next';

const config: NextConfig = {
  turbopack: { root: __dirname },
  poweredByHeader: false,
  devIndicators: false,
};
export default config;
