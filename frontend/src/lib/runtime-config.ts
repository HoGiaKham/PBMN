// lib/runtime-config.ts
export type RuntimeConfig = {
  BASE_URL: string | null;
  API_BASE_URL: string | null;
};

declare global {
  interface Window { __RUNTIME_CONFIG__?: RuntimeConfig }
}

/** Dùng ở server: đọc trực tiếp process.env (runtime thật) */
export function getServerRuntimeConfig(): RuntimeConfig {
  return {
    BASE_URL: process.env.BASE_URL ?? null,
    API_BASE_URL: process.env.API_BASE_URL ?? null,
  };
}

/** Dùng ở client: đọc đồng bộ, có sẵn NGAY từ script inject */
export function getClientRuntimeConfig(): RuntimeConfig {
  if (typeof window === 'undefined') {
    throw new Error('getClientRuntimeConfig chỉ dùng ở client');
  }
  return window.__RUNTIME_CONFIG__ ?? { BASE_URL: null, API_BASE_URL: null };
}

/** Dùng “universal” trong code chia sẻ (tự chọn server/client) */
export function getRuntimeConfig(): RuntimeConfig {
  return typeof window === 'undefined'
    ? getServerRuntimeConfig()
    : getClientRuntimeConfig();
}
