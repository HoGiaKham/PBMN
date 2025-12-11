import { getRuntimeConfig, httpRequest } from "@/lib/server"
import { clearAuthData } from "@/lib/shared/permissions-storage"
import type { AuthenticatedUser, LoginRequestDto, LoginResponseDto } from "../types"
import type { HttpResult } from "@/lib/shared/types"
import axios, { type AxiosRequestConfig } from "axios"

export async function login(payload: LoginRequestDto): Promise<LoginResponseDto> {
  const { API_BASE_URL } = getRuntimeConfig()
  const url = `${API_BASE_URL}/auth/login`

  const config: AxiosRequestConfig = {
    url,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: payload,
    withCredentials: true,
    validateStatus: (status) => status >= 200 && status < 300,
  }

  try {
    const res = await axios(config)
    const data = res.data

    // Check nếu response có success: false (business logic error)
    if (data && typeof data === "object" && data.success === false) {
      const error: any = new Error(data.message || "Đăng nhập thất bại")
      error.errorCode = data.errorCode
      error.statusCode = data.statusCode
      error.details = data.details
      error.timestamp = data.timestamp
      throw error
    }

    return data
  } catch (error: any) {
    // Không tự động logout khi login thất bại (401 là bình thường khi sai thông tin đăng nhập)
    // Chỉ xử lý và throw error để component có thể hiển thị

    // Nếu error đã có đầy đủ info (từ success: false check), throw luôn
    if (error.errorCode || error.statusCode) {
      throw error
    }

    // Nếu là axios error, extract message từ response
    const message = error?.response?.data?.message || error?.message || "Đăng nhập thất bại"
    throw new Error(message)
  }
}

export async function logout(): Promise<HttpResult> {
  return await httpRequest("/auth/logout", { method: "POST" })
}

export async function getProfile(): Promise<AuthenticatedUser> {
  return await httpRequest("/auth/me", { method: "GET" })
}

export async function handleLogout(redirectTo = "/login") {
  try {
    const { API_BASE_URL } = getRuntimeConfig()
    await axios.post(`${API_BASE_URL}/auth/logout`, null, {
      withCredentials: true,
    })
  } catch {
    // ignore
  } finally {
    // client cleanup (nếu có non-HttpOnly cookie vẫn xoá được)
    if (typeof window !== "undefined") {
      try {
        // Clear auth data (permissions and roles) from localStorage
        clearAuthData()
        localStorage.clear()
        sessionStorage.clear()
      } catch {}
      document.cookie = "auth_token=; Max-Age=0; path=/;"
      window.location.assign(redirectTo)
    }
  }
}
