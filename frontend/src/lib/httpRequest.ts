import axios, { AxiosRequestConfig, Method } from 'axios'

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
	const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
	const url = `${baseUrl}${endpoint}${options.query ? `?${options.query.toString()}` : ''}`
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
			await logoutNow('/login')   // ⬅️ logout ngay
			return Promise.reject(new Error('Phiên đăng nhập đã hết hạn.'))
		}
		const message = error?.response?.data?.message || error?.message || 'Unknown error'
		throw new Error(message)
	}
}

async function logoutNow(redirectTo = '/login') {
	try {
		const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
		await axios.post(`${baseUrl}/auth/logout`, null, { withCredentials: true });
	} catch {
		// ignore
	} finally {
		// client cleanup (nếu có non-HttpOnly cookie vẫn xoá được)
		if (typeof window !== 'undefined') {
			try { localStorage.clear(); sessionStorage.clear(); } catch { }
			document.cookie = 'auth_token=; Max-Age=0; path=/;';
			window.location.assign(redirectTo);
		}
	}
}