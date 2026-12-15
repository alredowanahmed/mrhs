import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function createNextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
    reactStrictMode: true,
    poweredByHeader: false,
    productionBrowserSourceMaps: false,
    eslint: {
      ignoreDuringBuilds: true,
    },
    typescript: {
      ignoreBuildErrors: false,
    },
    allowedDevOrigins: [
      '*.run.app',
      'ais-dev-s2dawl5g46dvc6rl6v3veh-597419380028.asia-southeast1.run.app',
      'ais-pre-s2dawl5g46dvc6rl6v3veh-597419380028.asia-southeast1.run.app',
      'localhost:3000',
    ],
    images: {
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'e.top4top.io',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'l.top4top.io',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: '*.top4top.io',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: 'utsthbhcioreztqxvnza.supabase.co',
          port: '',
          pathname: '/**',
        },
        {
          protocol: 'https',
          hostname: '*.supabase.co',
          port: '',
          pathname: '/**',
        },
      ],
    },
    transpilePackages: ['motion'],
    experimental: {
      webpackBuildWorker: true,
      webpackMemoryOptimizations: true,
    },
    async headers() {
      const securityHeaders = [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-DNS-Prefetch-Control', value: 'off' },
        { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
      ];
      if (process.env.NODE_ENV === 'production') {
        securityHeaders.push({
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000; includeSubDomains',
        });
      }
      return [
        {
          source: '/(.*)',
          headers: securityHeaders,
        },
      ];
    },
    async redirects() {
      return [
        {
          source: '/admin',
          destination: '/admin/dashboard',
          permanent: false,
        },
      ];
    },
    webpack: (config, { dev }) => {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      if (dev && process.env.DISABLE_HMR === 'true') {
        config.watchOptions = {
          ignored: /.*/,
        };
      }
      return config;
    },
  };
}
