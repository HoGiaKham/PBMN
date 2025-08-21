import axios from 'axios'
import { getRuntimeConfig } from '@/lib/server/runtime-config'
import { handleLogout } from '@/features/auth/services/auth-service'

export default async function uploadFile<T = any>(
  endpoint: string,
  file: File,
  options: {
    fieldName?: string
    headers?: Record<string, string>
    query?: URLSearchParams
    signal?: AbortSignal
    onProgress?: (percent: number) => void // callback progress
  } = {},
): Promise<T> {
  const { API_BASE_URL } = getRuntimeConfig()
  const url = `${API_BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ''}`

  const formData = new FormData()
  formData.append(options.fieldName || 'file', file)

  try {
    const res = await axios.post(url, formData, {
      headers: {
        ...(options.headers || {}),
      },
      withCredentials: true,
      signal: options.signal,
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          options.onProgress?.(percent)
        }
      },
      validateStatus: (s) => !!s && s >= 200 && s < 300,
    })

    return res.data
  } catch (error: any) {
    if (error?.response?.status === 401) {
      await handleLogout('/login')
      return Promise.reject(new Error('Phiên đăng nhập đã hết hạn.'))
    }
    const message = error?.response?.data?.message || error?.message || 'Unknown error'
    throw new Error(message)
  }
}
