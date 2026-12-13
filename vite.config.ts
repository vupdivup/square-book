import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Served from GitHub Pages at https://vupdivup.github.io/square-book/
  base: "/square-book/",
  plugins: [
    VitePWA({
      // A new service worker activates on its own; the next page load gets the new version.
      registerType: "autoUpdate",
      injectRegister: "script-defer",
      includeAssets: ["favicon.ico", "icon.svg", "apple-touch-icon-180x180.png"],
      manifest: {
        name: "The Square Book",
        short_name: "Square Book",
        description: "Randomized piano practice: keys, scales, chords, progressions and solfege.",
        theme_color: "#1d1b17",
        background_color: "#1d1b17",
        display: "standalone",
        orientation: "any",
        start_url: "./",
        scope: "./",
        icons: [
          { src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Not implied by autoUpdate with a script registration: without these a new version waits
        // until every tab and the installed app are closed, and refreshing keeps the old one.
        skipWaiting: true,
        clientsClaim: true,
        // Precache the whole app so it works offline after the first visit.
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
      },
    }),
  ],
});
