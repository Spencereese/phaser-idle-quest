import { defineConfig } from 'vite';

// Basic Vite + Phaser 3 + TS configuration.
// Phaser works great out of the box with Vite.
// We use a relative base so the game can be previewed from a subfolder or GitHub Pages if desired.
export default defineConfig({
  base: './',
  server: {
    port: 5173,
    host: true, // allow access from other devices on the same network (e.g. phone or other computers on WiFi)
  },
  build: {
    // Helps with larger Phaser bundles in production.
    chunkSizeWarningLimit: 1000,
  },
});