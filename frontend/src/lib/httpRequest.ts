import axios, { AxiosRequestConfig, Method } from 'axios'

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001'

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
	const url = `${BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ''}`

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
		const message =
			error.response?.data?.message ||
			error.message ||
			'Unknown error occurred'
		throw new Error(message)
	}
}
