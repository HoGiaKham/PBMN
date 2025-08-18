export function getRuntimeConfig<T=any>(): T {
  if (typeof window === 'undefined') return {} as T;
  return (window as any).__RUNTIME_CONFIG__ ?? {} as T;
}