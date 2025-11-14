import { getRuntimeConfig, httpRequest } from "@/lib/server"
import { clearPermissionsCookie } from "@/lib/server/permissions-cookie"
import { AuthenticatedUser, LoginRequestDto, LoginResponseDto } from "../types"
import { HttpResult } from "@/lib/shared/types"
import axios from "axios"

export async function login(payload: LoginRequestDto): Promise<LoginResponseDto> {
  return httpRequest("/auth/login", { method: "POST", body: payload })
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
        localStorage.clear()
        sessionStorage.clear()
      } catch {}
      document.cookie = "auth_token=; Max-Age=0; path=/;"
      clearPermissionsCookie()
      window.location.assign(redirectTo)
    }
  }
}
