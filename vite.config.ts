import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import {createHash} from 'node:crypto';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'Sawasdee Life 3D',
          short_name: 'Sawasdee',
          description:
            'Simulador de vida diaria, cultura, mercados y parques 3D de Tailandia con carga bajo demanda por ciudad y soporte offline.',
          theme_color: '#0B6E69',
          background_color: '#EAF3F4',
          display: 'standalone',
          orientation: 'landscape',
          start_url: './',
          scope: './',
          lang: 'es',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          // Keep core precache fast and lightweight; GLB models stream on demand.
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2,webmanifest}'],
          globIgnores: ['**/*.map', '**/assets/avatars/*.glb', '**/assets/landmarks/*.glb', '**/assets/bangkok/*.glb', '**/assets/pets/*.glb', '**/assets/furniture/*.glb'],
          maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
          navigateFallback: null,
          runtimeCaching: [
            {
              // Optimized rigged avatars (~1.4 MB combined), cached independently of app updates.
              urlPattern: /assets\/avatars\/.*\.glb/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sawasdee-avatar-models-v2',
                expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Modular PBR & extracted Bangkok assets — downloaded ONLY when entering Bangkok.
              urlPattern: /assets\/bangkok\/.*\.glb/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sawasdee-bangkok-models-v1',
                expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // High-detail CC0 companion pets — streamed on demand.
              urlPattern: /assets\/pets\/.*\.glb/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sawasdee-pets-models-v1',
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // High-detail CC0 modern furniture & builder assets — streamed on demand.
              urlPattern: /assets\/furniture\/.*\.glb/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sawasdee-furniture-models-v1',
                expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // City-specific real Thailand landmarks — downloaded ONLY when visiting that city.
              urlPattern: /assets\/landmarks\/.*\.glb/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sawasdee-city-landmarks-v1',
                expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Keep last live Thailand weather available offline.
              urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'sawasdee-weather-api-v1',
                expiration: { maxEntries: 16, maxAgeSeconds: 60 * 15 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        writeBundle(): void {
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'sawasdee-release-manifest',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const packageJson = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf8')) as {version?: string};
          const included = /\.(js|css|html|ico|png|svg|jpe?g|webp|woff2?|glb|webmanifest)$/i;
          const walk = (directory: string): string[] => fs.readdirSync(directory, {withFileTypes: true}).flatMap((entry) => {
            const fullPath = path.join(directory, entry.name);
            return entry.isDirectory() ? walk(fullPath) : [fullPath];
          });
          const assets = walk(distDir)
            .filter((file) => included.test(file) && !file.endsWith('release-manifest.json') && !file.endsWith('.map'))
            .map((file) => {
              const bytes = fs.readFileSync(file);
              return {
                path: path.relative(distDir, file).split(path.sep).join('/'),
                size: bytes.byteLength,
                hash: createHash('sha256').update(bytes).digest('hex'),
              };
            });
          const buildId = process.env.GITHUB_SHA?.slice(0, 7) ?? String(Date.now());
          const releaseVersion = `${packageJson.version ?? '0.1.0'}+${buildId}`;
          fs.writeFileSync(
            path.join(distDir, 'release-manifest.json'),
            JSON.stringify({version: releaseVersion, assets}),
          );
        },
      },
    ],
    // Pre-bundle React and Three.js libraries at boot so lazy discovery
    // with HMR disabled cannot split modules or trigger invalidations.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'lucide-react',
        'three',
        'three/addons/controls/OrbitControls.js',
        'three/addons/environments/RoomEnvironment.js',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/three')) return 'three';
            if (id.includes('node_modules/lucide-react')) return 'icons';
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
