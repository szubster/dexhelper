import path from 'node:path';
import { codecovVitePlugin } from '@codecov/vite-plugin';
import { pokedataPlugin } from '@dexhelper/vite-plugins';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, type PluginOption } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const sourceDir = path.resolve(import.meta.dirname, 'data/db');
  const isCloudflarePages = process.env['CF_PAGES'] === '1' || process.env['CF_PAGES'] === 'true';
  const isVitest = Boolean(process.env['VITEST']);
  const isTestMode = isVitest || mode === 'test';
  const codecovToken = process.env['CODECOV_TOKEN'];

  const plugins: PluginOption[] = [
    pokedataPlugin({ sourceDir }),
    tanstackRouter({
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
    !isTestMode &&
      VitePWA({
        registerType: 'autoUpdate',
        // PNGs are already matched by globPatterns below; avoid duplicating manifest icons in precache.
        includeManifestIcons: false,
        manifest: {
          name: 'DexHelper',
          short_name: 'DexHelper',
          description: 'Offline-first Pokédex and save-file assistant for Pokémon Gen 1–3',
          display: 'standalone',
          background_color: '#09090b',
          theme_color: '#ef4444',
          icons: [
            {
              src: 'icon-96.png',
              sizes: '96x96',
              type: 'image/png',
            },
            {
              src: 'icon-192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: 'icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable',
            },
          ],
        },
        workbox: {
          // index.html is intentionally NOT precached and never served from cache,
          // so a stale shell can't reference assets removed by a newer deploy.
          globPatterns: ['**/*.{js,css,woff2,ico,png,svg}'],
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
              urlPattern:
                /^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/.*\.png$/,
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
    !isVitest &&
      process.env['ANALYZE'] === 'true' &&
      visualizer({
        filename: 'stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
    !isVitest && codecovToken
      ? codecovVitePlugin({
          enableBundleAnalysis: true,
          bundleName: 'dexhelper',
          uploadToken: codecovToken,
          gitService: 'github',
        })
      : false,
  ];

  return {
    base: isCloudflarePages ? '/' : '/dexhelper/',
    plugins,
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
        // Deduplicate class-variance-authority's clsx dependency onto cn
        clsx: 'cn',
      },
    },
    build: {
      chunkSizeWarningLimit: 1000,
      sourcemap: process.env['ANALYZE'] === 'true',
      reportCompressedSize: true,
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              {
                name: 'react',
                priority: 40,
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:react|react-dom|scheduler|use-sync-external-store)[\\/]/,
              },
              {
                name: 'router',
                priority: 30,
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?@tanstack[\\/](?:react-router|router-core|history|store|react-store)[\\/]/,
              },
              {
                name: 'query',
                priority: 30,
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?@tanstack[\\/](?:react-query|query-core)[\\/]/,
              },
              {
                name: 'virtual',
                priority: 30,
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?@tanstack[\\/](?:react-virtual|virtual-core)[\\/]/,
              },
              {
                name: 'msgpackr',
                priority: 25,
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?msgpackr[\\/]/,
              },
              {
                name: 'ui-primitives',
                priority: 20,
                test: /(?:packages[\\/]ui[\\/]|node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:cn|class-variance-authority|lucide-react)[\\/])/,
              },
              {
                name: 'vendor',
                priority: 15,
                test: /node_modules[\\/](?:\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(?:zustand|idb)[\\/]/,
              },
            ],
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
