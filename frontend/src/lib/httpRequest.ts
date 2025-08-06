import axios, { AxiosRequestConfig, Method } from 'axios'
import { API_BASE_URL } from './constants'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

interface RequestOptions<T = any> {
	method?: HttpMethod
	headers?: Record<string, string>
	body?: T
	query?: URLSearchParams
	signal?: AbortSignal
}

export default async function httpRequest<TResponse = any, TBody = any>(
	endpoint: string,
	options: RequestOptions<TBody> = {}
): Promise<TResponse> {
	const url = `${API_BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ''}`

	const method = options.method || 'GET'

	const config: AxiosRequestConfig = {
		url,
		method: method as Method,
		headers: {
			'Content-Type': 'application/json',
			...(options.headers || {}),
		},
		data: options.body,
		signal: options.signal,
		withCredentials: true,
	}

	try {
		const response = await axios(config)
		return response.data
	} catch (error: any) {
		if (error.response?.status === 401) {
			console.warn('⚠️ Token hết hạn hoặc không hợp lệ. Đang đăng xuất...')

			// ✅ Clear localStorage
			localStorage.clear()

			// ✅ Optional: Clear cookies (nếu bạn không dùng HttpOnly)
			document.cookie = 'auth_token=; Max-Age=0; path=/;'

			// ✅ Redirect về login
			window.location.href = '/login'

			// Nếu muốn chặn toàn bộ code tiếp theo, return Promise.reject:
			return Promise.reject(new Error('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'))
		}

		// ❌ Nếu là lỗi khác
		const message = error.response?.data?.message || error.message || 'Unknown error occurred'
		throw new Error(message)
	}
}
