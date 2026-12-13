import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const isAndroid = mode === 'android';

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(!isAndroid
        ? [
            VitePWA({
              registerType: 'autoUpdate',
              includeAssets: ['icons/icon-192.svg', 'icons/icon-512.svg', 'assets/characters.json'],
              manifest: {
                name: 'SliceOfEnglish - 二次元微精听',
                short_name: 'SliceOfEnglish',
                description: '二次元 AVG 视觉小说风格的英语四步微精听 PWA',
                theme_color: '#0f172a',
                background_color: '#0f172a',
                display: 'standalone',
                orientation: 'portrait',
                start_url: '/',
                icons: [
                  {
                    src: '/icons/icon-192.svg',
                    sizes: '192x192',
                    type: 'image/svg+xml',
                    purpose: 'any maskable',
                  },
                  {
                    src: '/icons/icon-512.svg',
                    sizes: '512x512',
                    type: 'image/svg+xml',
                    purpose: 'any maskable',
                  },
                ],
              },
              workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
                runtimeCaching: [
                  {
                    urlPattern: /\/assets\/.*/,
                    handler: 'CacheFirst',
                    options: {
                      cacheName: 'avg-assets',
                      expiration: {
                        maxEntries: 60,
                        maxAgeSeconds: 60 * 60 * 24 * 30,
                      },
                    },
                  },
                ],
              },
            }),
          ]
        : []),
    ],
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
        },
      },
    },
  };
});
