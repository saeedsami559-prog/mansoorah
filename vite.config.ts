/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { BASE, SITE } from './scripts/host.mjs';

// GitHub Pages serves the site from /mansoorah/; Cloudflare Pages (or another host) from the root: scripts/host.mjs
const base = BASE;
const siteUrl = SITE;

export default defineConfig({
  base,
  define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      includeAssets: ['brand/*.svg', 'brand/*.png', 'favicon.ico'],
      manifest: {
        id: base,
        name: 'Mansoorah – Smart Home Experts in Oman',
        short_name: 'Mansoorah',
        description: 'Book verified Omani technicians for smart-home installation and tech maintenance at fixed prices.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        categories: ['lifestyle', 'shopping', 'utilities'],
        background_color: '#F7F9FC',
        theme_color: '#1C5AA6',
        icons: [
          { src: 'brand/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'brand/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // the richer install window on Android and desktop (as in the Smart Plant Pot)
        screenshots: [
          {
            src: 'brand/screens/phone-en.png',
            sizes: '780x1688',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'Mansoorah app home',
          },
          {
            src: 'brand/screens/phone-ar.png',
            sizes: '780x1688',
            type: 'image/png',
            form_factor: 'narrow',
            label: 'تطبيق منصورة',
          },
          {
            src: 'brand/screens/tablet-en.png',
            sizes: '1180x820',
            type: 'image/png',
            form_factor: 'wide',
            label: 'Mansoorah on a tablet',
          },
        ],
        shortcuts: [
          {
            name: 'Book a service',
            short_name: 'Book',
            url: `${base}services`,
            icons: [{ src: 'brand/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'My bookings',
            short_name: 'Bookings',
            url: `${base}bookings`,
            icons: [{ src: 'brand/icon-192.png', sizes: '192x192' }],
          },
          {
            name: 'Smart Home Explorer',
            short_name: 'Explorer',
            url: `${base}explore`,
            icons: [{ src: 'brand/icon-192.png', sizes: '192x192' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,ico,webmanifest}'],
        globIgnores: ['**/og-image.png', '**/*/index.html', '**/brand/screens/**'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        importScripts: ['notify-sw.js'],
      },
    }),
  ],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          forms: ['react-hook-form', 'zod', '@hookform/resolvers'],
        },
      },
    },
  },
  server: { port: 5173 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
