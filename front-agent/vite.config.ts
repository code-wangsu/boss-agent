import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { mobileRpxPlugin } from "./src/configs/rpx";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const proxyPrefix = env.VITE_API_PROXY_PREFIX || "/api";
  const backendHost = env.VITE_BACKEND_HOST || "127.0.0.1";
  const backendPort = env.VITE_BACKEND_PORT || "8001";

  return {
    plugins: [vue()],
    css: { postcss: { plugins: [mobileRpxPlugin()] } },
    server: {
      host: "0.0.0.0",
      port: 5713,
      strictPort: true,
      proxy: {
        [proxyPrefix]: {
          target: `http://${backendHost}:${backendPort}`,
          changeOrigin: true,
        },
      },
    },
  };
});
