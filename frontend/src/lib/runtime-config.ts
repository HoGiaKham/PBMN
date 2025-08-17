// lib/runtime-config.ts
type RuntimeConfig = {
	BASE_URL: string | null
	API_BASE_URL: string | null
};

let cached: RuntimeConfig | null = null;

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
	if (cached) return cached;

	if (typeof window === 'undefined') {
		// SSR / Route Handler: đọc env lúc chạy
		cached = {
			BASE_URL: process.env.BASE_URL ?? null,
			API_BASE_URL: process.env.API_BASE_URL ?? null,
		};
		return cached;
	}

	// Browser: lấy từ API và cache trong module
	const res = await fetch('/api/env', { cache: 'no-store' });
	cached = await res.json();
	return cached!;
}
