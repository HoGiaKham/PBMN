
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions extends RequestInit {
	method?: HttpMethod;
	headers?: Record<string, string>;
	body?: any;
	query?: URLSearchParams;
}

export default async function httpRequest<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
	const url = `${BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ''}`;

	const headers = {
		'Content-Type': 'application/json',
		...(options.headers || {}),
	};

	const config: RequestInit = {
		...options,
		headers,
		body: options.body ? JSON.stringify(options.body) : undefined,
	};

	const res = await fetch(url, config);

	if (!res.ok) {
		const errorBody = await res.json().catch(() => ({}));
		throw new Error(errorBody.message || 'API Error');
	}

	return res.json();
}
