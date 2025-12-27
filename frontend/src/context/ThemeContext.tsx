"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

type ColorScheme = "light" | "dark" | "system"

type ThemeContextValue = {
  // Sidebar
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void
  sidebarMobileOpen: boolean
  openSidebar: () => void
  closeSidebar: () => void

  // Màu sắc (để mở rộng sau)
  colorScheme: ColorScheme
  setColorScheme: (m: ColorScheme) => void
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

const STORAGE_KEYS = {
  sidebar: "ui:layout:sidebarCollapsed",
  color: "ui:color-scheme",
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsedState] = useState(false)
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false)
  const [colorScheme, setColorSchemeState] = useState<ColorScheme>("light")

  // Load trạng thái từ localStorage
  useEffect(() => {
    if (typeof window === "undefined") return
    const s = localStorage.getItem(STORAGE_KEYS.sidebar)
    const c = localStorage.getItem(STORAGE_KEYS.color) as ColorScheme | null
    if (s != null) setSidebarCollapsedState(s === "1")
    if (c === "light" || c === "dark" || c === "system") setColorSchemeState(c)
  }, [])

  // Apply attribute cho layout (ảnh hưởng CSS variables, ví dụ width sidebar)
  useEffect(() => {
    document.documentElement.setAttribute(
      "data-layout",
      sidebarCollapsed ? "collapsed" : "expanded",
    )
    localStorage.setItem(STORAGE_KEYS.sidebar, sidebarCollapsed ? "1" : "0")
  }, [sidebarCollapsed])

  // Close drawer on route change when user resizes back to desktop size
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarMobileOpen(false)
      }
    }
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  // (tùy chọn) Apply color scheme
  useEffect(() => {
    document.documentElement.setAttribute("data-color-scheme", colorScheme)
    localStorage.setItem(STORAGE_KEYS.color, colorScheme)
  }, [colorScheme])

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsedState((v) => !v)
  }, [])
  const setSidebarCollapsed = useCallback((v: boolean) => setSidebarCollapsedState(v), [])
  const openSidebar = useCallback(() => setSidebarMobileOpen(true), [])
  const closeSidebar = useCallback(() => setSidebarMobileOpen(false), [])

  // Lock scroll when mobile drawer is open
  useEffect(() => {
    if (sidebarMobileOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
  }, [sidebarMobileOpen])

  const setColorScheme = useCallback((m: ColorScheme) => setColorSchemeState(m), [])

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      toggleSidebar,
      setSidebarCollapsed,
      sidebarMobileOpen,
      openSidebar,
      closeSidebar,
      colorScheme,
      setColorScheme,
    }),
    [
      sidebarCollapsed,
      toggleSidebar,
      setSidebarCollapsed,
      sidebarMobileOpen,
      openSidebar,
      closeSidebar,
      colorScheme,
      setColorScheme,
    ],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
