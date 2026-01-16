import { handleLogout } from "@/features/auth/services/auth-service"
import { clearAuthData } from "@/lib/shared/permissions-storage"
import axios from "axios"
import type { AxiosRequestConfig, Method } from "axios"
import { getRuntimeConfig } from "@/lib/server/getRuntimeConfig"

export default async function httpRequest<T = any, B = any>(
  endpoint: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"
    headers?: Record<string, string>
    body?: B
    query?: URLSearchParams
    signal?: AbortSignal
  } = {},
): Promise<T> {
  const { API_BASE_URL } = getRuntimeConfig()
  const url = `${API_BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ""}`

  const clientTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const config: AxiosRequestConfig = {
    url,
    method: (options.method || "GET") as Method,
    headers: {
      "Content-Type": "application/json",
      "X-Timezone": clientTimeZone,
      ...(options.headers || {})
    },
    data: options.body,
    signal: options.signal,
    withCredentials: true,
    validateStatus: (s) => !!s && s >= 200 && s < 300,
  }

  try {
    const res = await axios(config)
    const data = res.data

    // Check nếu response có success: false (business logic error)
    if (data && typeof data === "object" && data.success === false) {
      const error: any = new Error(data.message || "Request failed")
      error.errorCode = data.errorCode
      error.statusCode = data.statusCode
      error.details = data.details
      error.timestamp = data.timestamp
      throw error
    }

    return data
  } catch (error: any) {
    if (error?.response?.status === 401) {
      // Clear permissions when unauthorized (token expired/invalid)
      clearAuthData()
      await handleLogout("/login")
      return Promise.reject(new Error("Phiên đăng nhập đã hết hạn."))
    }

    // Nếu error đã có đầy đủ info (từ success: false check), throw luôn
    if (error.errorCode || error.statusCode) {
      throw error
    }

    // Nếu là axios error, extract message từ response
    const message = error?.response?.data?.message || error?.message || "Unknown error"
    throw new Error(message)
  }
}

/**
 * Upload request với FormData (multipart/form-data)
 * Dùng cho upload files, không set Content-Type để browser tự động set boundary
 */
export async function httpUploadRequest<T = any>(
  endpoint: string,
  formData: FormData,
  options: {
    method?: "POST" | "PUT"
    headers?: Record<string, string>
    query?: URLSearchParams
    signal?: AbortSignal
    responseType?: "json" | "blob"
    onUploadProgress?: (progressEvent: any) => void
  } = {},
): Promise<T> {
  const { API_BASE_URL } = getRuntimeConfig()
  const url = `${API_BASE_URL}${endpoint}${options.query ? `?${options.query.toString()}` : ""}`

  const config: AxiosRequestConfig = {
    url,
    method: (options.method || "POST") as Method,
    data: formData,
    signal: options.signal,
    withCredentials: true,
    validateStatus: (s) => !!s && s >= 200 && s < 300,
    onUploadProgress: options.onUploadProgress,
    // KHÔNG set Content-Type - axios sẽ tự động set multipart/form-data với boundary cho FormData
    headers: options.headers || {},
    responseType: options?.responseType,
  }

  try {
    const res = await axios(config)
    const data = res.data

    // Check nếu response có success: false (business logic error)
    if (data && typeof data === "object" && data.success === false) {
      const error: any = new Error(data.message || "Request failed")
      error.errorCode = data.errorCode
      error.statusCode = data.statusCode
      error.details = data.details
      error.timestamp = data.timestamp
      throw error
    }

    return data
  } catch (error: any) {
    if (error?.response?.status === 401) {
      // Clear permissions when unauthorized (token expired/invalid)
      clearAuthData()
      await handleLogout("/login")
      return Promise.reject(new Error("Phiên đăng nhập đã hết hạn."))
    }

    // Nếu error đã có đầy đủ info (từ success: false check), throw luôn
    if (error.errorCode || error.statusCode) {
      throw error
    }

    // Nếu là axios error, extract message từ response
    const message = error?.response?.data?.message || error?.message || "Unknown error"
    throw new Error(message)
  }
}
