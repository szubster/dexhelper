import { tanstackRouter } from '@tanstack/router-plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';
import { codecovVitePlugin } from "@codecov/vite-plugin";
import { VitePWA } from 'vite-plugin-pwa';
import { browserslistToTargets } from 'lightningcss';
import browserslist from 'browserslist';

import { pokedataPlugin } from '@dexhelper/vite-plugins';

export default defineConfig(() => {
  const sourceDir = path.resolve(import.meta.dirname, 'data/db');
  const target = 'esnext';
  const isCloudflarePages = process.env['CF_PAGES'] === '1' || process.env['CF_PAGES'] === 'true';

  return {
    base: isCloudflarePages ? '/' : '/dexhelper/',
    plugins: [
      pokedataPlugin({ sourceDir }),
      tanstackRouter({
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'DexHelper',
          short_name: 'DexHelper',
          description: 'A modern Pokedex with AI assistance',
          display: 'standalone',
          background_color: '#18181b',
          theme_color: '#ef4444',
          icons: [
            {
              src: 'icon-96.png',
              sizes: '96x96',
              type: 'image/png'
            },
            {
              src: 'icon-192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: 'icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        },
        workbox: {
          // index.html is intentionally NOT precached and never served from cache,
          // so a stale shell can't reference assets removed by a newer deploy.
          globPatterns: ['**/*.{js,css,ico,png,svg,json}'],
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          runtimeCaching: [
            {
              urlPattern: ({ request }: { request: Request }) => request.mode === 'navigate',
              handler: 'NetworkOnly',
            },
            {
              urlPattern: /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/.*\.png$/,
              handler: 'CacheFirst',
              // (CacheFirst falls through to network on cache miss; failures are not cached)
              options: {
                // v2: bumped to drop previously cached opaque (possibly failed) responses
                cacheName: 'pokemon-sprites-v2',
                expiration: {
                  maxEntries: 500,
                  maxAgeSeconds: 60 * 60 * 24 * 30, // 30 Days
                },
                cacheableResponse: {
                  // Only cache successful CORS responses; opaque (status 0) can hide errors
                  statuses: [200],
                },
              },
            },
          ],
        },
      }),
      process.env['ANALYZE'] === 'true' && visualizer({
        filename: 'stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
      codecovVitePlugin({
        enableBundleAnalysis: process.env['CODECOV_TOKEN'] !== undefined,
        bundleName: "dexhelper",
        uploadToken: process.env['CODECOV_TOKEN'] ?? '',
        gitService: "github",
      }),
    ].filter(Boolean),
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        'clsx': 'cn',
        'tailwind-merge': 'cn',
      },
    },
    css: {
      transformer: 'lightningcss' as const,
      lightningcss: {
        targets: browserslistToTargets(browserslist('last 1 Chrome version')),
      },
    },
    build: {
      target,
      chunkSizeWarningLimit: 1000,
      cssMinify: 'lightningcss' as const,
      assetsInlineLimit: 102400, // Inline assets up to 100KB
      sourcemap: process.env['ANALYZE'] === 'true',
      reportCompressedSize: true,
      rollupOptions: {
        output: {
          manualChunks(id, { getModuleInfo }) {
            if (id.includes('packages/ui/')) {
              const info = getModuleInfo(id);
              // Heuristic: Consolidate micro-primitives (< 3.5 KB) into a single cacheable chunk
              // to eliminate micro-chunk request waterfalls and maximize Gzip dictionary efficiency.
              // Heavier/complex components (>= 3.5 KB) remain dynamic and route-co-located.
              if ((info?.code?.length ?? 0) < 3500) {
                return 'ui-primitives';
              }
              return undefined;
            }
            if (id.includes('node_modules')) {
              if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
                return 'react';
              }
              if (id.includes('/@tanstack/')) {
                if (id.includes('router')) return 'router';
                if (id.includes('query')) return 'query';
              }
              if (id.includes('/msgpackr/')) {
                return 'msgpackr';
              }
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env['DISABLE_HMR'] !== 'true',
    },
  };
});
