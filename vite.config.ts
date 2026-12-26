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
          name: 'Sawasdee Life',
          short_name: 'Sawasdee',
          description:
            'Simulador de vida diaria, cultura, mercados y parques 3D con soporte offline completo.',
          theme_color: '#0B6E69',
          background_color: '#EAF3F4',
          display: 'standalone',
          orientation: 'any',
          start_url: './',
          scope: './',
          lang: 'th',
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
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2,webmanifest}'],
          maximumFileSizeToCacheInBytes: 32 * 1024 * 1024,
          navigateFallback: null,
          runtimeCaching: [
            {
              // Download and cache only the selected avatar, not both models at install.
              urlPattern: /avatars.*glb$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'sawasdee-avatar-models-v1',
                expiration: { maxEntries: 2, maxAgeSeconds: 60 * 60 * 24 * 365 },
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
