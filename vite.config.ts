import { defineConfig, type Plugin } from 'vite';

// The platform's distribution sends no CSP, so the app sets its own as a <meta> tag.
// Build only: the dev server needs inline scripts for hot reload.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ');

function cspMeta(): Plugin {
  return {
    name: 'csp-meta',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      },
    ],
  };
}

// Local work only: the shared theme lives on the platform, so dev and preview fetch it from there.
const sharedTheme = {
  '/_tkm': { target: 'https://websites.tkmworks.co.in', changeOrigin: true },
};

export default defineConfig({
  server: { proxy: sharedTheme },
  preview: { proxy: sharedTheme },
  base: '/', // the app owns its whole subdomain
  plugins: [cspMeta()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
  test: { environment: 'jsdom' },
} as Parameters<typeof defineConfig>[0]);
