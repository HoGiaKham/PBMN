import { handleLogout } from '@/features/auth/services/auth-service';
import axios, { AxiosRequestConfig, Method } from 'axios';
import { getRuntimeConfig } from '@/lib/server/runtime-config';

export default async function httpRequest<T = any, B = any>(
	endpoint: string,
	options: {
		method?: 'GET' | 'POST' | 'PUT' | 'DELETE',
		headers?: Record<string, string>,
		body?: B,
		query?: URLSearchParams,
		signal?: AbortSignal
	} = {}
): Promise<T> {
	const { API_BASE_URL } = getRuntimeConfig();
	const url = `${API_BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ''}`

	console.log(url);
	
	const config: AxiosRequestConfig = {
		url,
		method: (options.method || 'GET') as Method,
		headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
		data: options.body,
		signal: options.signal,
		withCredentials: true,
		validateStatus: s => !!s && s >= 200 && s < 300
	}

	try {
		const res = await axios(config)
		return res.data
	} catch (error: any) {
		if (error?.response?.status === 401) {
			await handleLogout('/login')
			return Promise.reject(new Error('Phiên đăng nhập đã hết hạn.'))
		}
		const message = error?.response?.data?.message || error?.message || 'Unknown error'
		
		console.log(message);
		
		throw new Error(message)
	}
}

