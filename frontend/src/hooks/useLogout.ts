"use client"

import { useRouter } from "next/navigation"
import type { Route } from "next"
import { mutate as swrMutate } from "swr"
import { useQueryClient } from "@tanstack/react-query"
import { logout as apiLogout } from "@/features/auth/services/auth-service"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

type UseLogoutOptions = {
  redirectTo?: string // Mặc định về "/login"
  clearAllStorage?: boolean // Nếu muốn clear toàn bộ localStorage/sessionStorage
}

export function useLogout(options: UseLogoutOptions = {}) {
  const { redirectTo = "/login", clearAllStorage = false } = options

  const router = useRouter()
  const queryClient = useQueryClient()
  const authStore = useAuthStore()

  const clearBrowserCaches = async () => {
    // 1) React Query
    try {
      queryClient.clear() // Xóa toàn bộ cache queries
    } catch {}

    // 2) SWR
    try {
      // Xóa tất cả cache SWR mà không revalidate
      await swrMutate(() => true, undefined, { revalidate: false })
    } catch {}

    // 3) Service Worker & Cache API (nếu app là PWA)
    try {
      if (typeof window !== "undefined" && "caches" in window) {
        const keys = await caches.keys()
        await Promise.all(keys.map((k) => caches.delete(k)))
      }
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations()
        await Promise.all(regs.map((r) => r.unregister()))
      }
    } catch {}

    // 4) Xóa các storage app-specific
    try {
      if (clearAllStorage) {
        localStorage.clear()
        sessionStorage.clear()
      } else {
        // Xoá đúng các key auth để tránh xoá nhầm thứ khác
        localStorage.removeItem("token")
        sessionStorage.removeItem("token")
        // Nếu Zustand có persist: thường có prefix "persist:"
        Object.keys(localStorage).forEach((k) => {
          if (k.startsWith("persist:")) localStorage.removeItem(k)
        })
      }
    } catch {}

    // 5) Reset Zustand store (nếu có hàm reset)
    try {
      authStore?.reset?.()
    } catch {}
  }

  const doLogout = async () => {
    // 0) Gọi API logout (xoá cookie HttpOnly ở server)
    try {
      await apiLogout() // <-- bạn đã có sẵn
    } catch (e) {
      // Không block logout client-side dù API fail
      console.warn("logout API failed (ignored):", e)
    }

    await clearBrowserCaches()

    // 6) Điều hướng & refresh RSC cache
    try {
      router.replace(redirectTo as Route)
      // refresh để buộc RSC refetch (xoá cache dữ liệu server)
      router.refresh()
    } catch {}

    // 7) Hard reload để chắc chắn memory cache client bị reset
    // (đặt setTimeout để chờ router.replace ổn định)
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.location.reload()
      }
    }, 0)
  }

  return { logout: doLogout }
}
