import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const devCspPlugin = (): Plugin => ({
  name: "dictaste-dev-csp",
  transformIndexHtml: {
    order: "pre",
    handler(html, ctx) {
      if (!ctx.server) return html;
      return html
        .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
        .replace(
          "http://127.0.0.1:*;",
          "http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*;"
        );
    }
  }
});

const commonSecurityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(self)"
};

export default defineConfig({
  plugins: [
    devCspPlugin(),
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Dictaste",
        short_name: "Dictaste",
        description: "Speak it. Polish it. Ship it.",
        theme_color: "#090a0b",
        background_color: "#090a0b",
        display: "standalone",
        orientation: "portrait-primary",
        start_url: "/",
        scope: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: {
        navigateFallback: "/index.html",
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"]
      }
    })
  ],
  server: {
    host: "127.0.0.1",
    port: 4173,
    headers: commonSecurityHeaders
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    headers: commonSecurityHeaders
  }
});
