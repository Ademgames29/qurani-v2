import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || '/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'binary-download-headers',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const rawUrl = req.url || '';
            const qIndex = rawUrl.indexOf('?');
            const cleanUrl = qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl;
            const queryStr = qIndex >= 0 ? rawUrl.slice(qIndex + 1) : '';
            const params = new URLSearchParams(queryStr);
            if (cleanUrl === '/download' || cleanUrl === '/download/') {
              req.url = '/download.html' + (queryStr ? `?${queryStr}` : '');
            } else if (cleanUrl === '/app' || cleanUrl === '/app/' || cleanUrl === '/app.html') {
              req.url = '/index.html' + (queryStr ? `?${queryStr}` : '');
            } else if (
              cleanUrl === '/' &&
              params.get('mobile') !== '1' &&
              !params.get('guide') &&
              !params.get('install') &&
              params.get('frame') !== '1' &&
              params.get('source') !== 'pwa'
            ) {
              req.url = '/download.html';
            }
            const fileName = path.basename(cleanUrl);
            if (cleanUrl.endsWith('.apk')) {
              res.setHeader('Content-Type', 'application/vnd.android.package-archive');
              res.setHeader('Content-Disposition', `attachment; filename="${fileName || 'qurani-android.apk'}"`);
              res.setHeader('Cache-Control', 'no-store');
            } else if (cleanUrl.endsWith('.sha256')) {
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
            } else if (cleanUrl.endsWith('.zip')) {
              res.setHeader('Content-Type', 'application/zip');
              res.setHeader('Content-Disposition', `attachment; filename="${fileName || 'qurani-all-in-one-android-ios.zip'}"`);
              res.setHeader('Cache-Control', 'no-store');
            } else if (cleanUrl.endsWith('.ipa')) {
              res.setHeader('Content-Type', 'application/octet-stream');
              res.setHeader('Content-Disposition', `attachment; filename="${fileName || 'Qurani.ipa'}"`);
              res.setHeader('Cache-Control', 'no-store');
            }
            next();
          });
        }
      }
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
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
