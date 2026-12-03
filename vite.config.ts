import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import fs from "fs";
import path from "path";

function precacheSwAssetsPlugin(): Plugin {
  return {
    name: "precache-sw-assets",
    closeBundle() {
      const distDir = path.resolve(__dirname, "dist");
      const assetsDir = path.join(distDir, "assets");
      const swPath = path.join(distDir, "sw.js");
      if (!fs.existsSync(assetsDir) || !fs.existsSync(swPath)) return;
      const assetFiles = fs
        .readdirSync(assetsDir)
        .filter((file) => file.endsWith(".js") || file.endsWith(".css"))
        .map((file) => `/assets/${file}`);
      const swSource = fs.readFileSync(swPath, "utf-8");
      const injected = swSource.replace(
        "/* __BUILD_ASSETS__ */ []",
        JSON.stringify(assetFiles),
      );
      fs.writeFileSync(swPath, injected, "utf-8");
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5173,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), precacheSwAssetsPlugin()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    target: "esnext",
    minify: "terser",
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom", "react-router-dom"],
          firebase: ["firebase/app", "firebase/auth", "firebase/firestore"],
          ui: ["framer-motion", "lucide-react"],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  optimizeDeps: {
    include: ["react", "react-dom", "react-router-dom", "firebase/app", "firebase/auth", "firebase/firestore"],
  },
}));
