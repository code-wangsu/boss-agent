/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_ENV?: string;
  readonly VITE_BASE_PATH?: string;
  readonly VITE_API_BASE?: string;
  readonly VITE_REQUEST_TIMEOUT?: string;
  readonly VITE_LONG_REQUEST_TIMEOUT?: string;
  readonly VITE_API_PROXY_PREFIX?: string;
  readonly VITE_BACKEND_HOST?: string;
  readonly VITE_BACKEND_PORT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
