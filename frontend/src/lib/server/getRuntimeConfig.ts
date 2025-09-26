export function getRuntimeConfig<T = any>(): T {
  if (typeof window === "undefined")
    return {
      BASE_URL: process.env.BASE_URL ?? null,
      API_BASE_URL: process.env.API_BASE_URL ?? null,
      MINIO_PUBLIC_URL: process.env.MINIO_PUBLIC_URL ?? null,
    } as T
  return (window as any).__RUNTIME_CONFIG__ ?? ({} as T)
}
