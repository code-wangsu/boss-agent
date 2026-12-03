import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";

function normalizeBase(rawBase?: string, fallback = "/"): string {
  const trimmed = (rawBase || fallback).trim();
  if (!trimmed || trimmed === "/") return "/";
  return `/${trimmed.replace(/^\/+|\/+$/g, "")}/`;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const base = normalizeBase(
    env.VITE_BASE_PATH,
    mode === "production" ? "/admin/" : "/",
  );
  const proxyPrefix = env.VITE_API_PROXY_PREFIX || "/api";
  const backendHost = env.VITE_BACKEND_HOST || "127.0.0.1";
  const backendPort = env.VITE_BACKEND_PORT || "8001";

  return {
    base,
    plugins: [vue()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "src"),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: (content: string, filename: string) => {
            const normalized = filename.replace(/\\/g, "/");
            if (
              normalized.endsWith("/styles/variables.scss") ||
              normalized.endsWith("/styles/theme.scss")
            ) {
              return content;
            }
            return `@use "@/styles/variables.scss" as *;\n${content}`;
          },
        },
      },
    },
    server: {
      host: "0.0.0.0",
      port: 3002,
      strictPort: true,
      proxy: {
        [proxyPrefix]: {
          target: `http://${backendHost}:${backendPort}`,
          changeOrigin: true,
        },
      },
    },
    preview: {
      host: "0.0.0.0",
      port: 3002,
    },
    build: {
      outDir: "dist-admin",
    },
  };
});
