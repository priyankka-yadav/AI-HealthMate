import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendDir, "");

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    server: {
      proxy: {
        "/api/disease": {
          target: env.VITE_ACCOUNT_API_PROXY_TARGET || "http://127.0.0.1:8003",
          changeOrigin: true,
        },
        "/api/medicine": {
          target: env.VITE_ACCOUNT_API_PROXY_TARGET || "http://127.0.0.1:8003",
          changeOrigin: true,
        },
        "/api/report": {
          target: env.VITE_ACCOUNT_API_PROXY_TARGET || "http://127.0.0.1:8003",
          changeOrigin: true,
        },
        "/api": {
          target: env.VITE_ACCOUNT_API_PROXY_TARGET || "http://127.0.0.1:8003",
          changeOrigin: true,
        },
      },
      fs: { allow: [path.resolve(frontendDir, "../..") ] },
    },
  };
});
