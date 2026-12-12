import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt"],
      manifest: {
        name: "AI Campus",
        short_name: "AI Campus",
        description: "Class timetables, campus rooms, and student services",
        theme_color: "#1d5d4f",
        background_color: "#f7f5ef",
        display: "standalone",
        icons: [
          {
            src: "/logo.jpg",
            sizes: "1024x1024",
            type: "image/jpeg"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,jpg,png,svg,woff,woff2}"],
      }
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
