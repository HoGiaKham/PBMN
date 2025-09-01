"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

type ColorScheme = "light" | "dark" | "system"

type ThemeContextValue = {
  // Sidebar
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (v: boolean) => void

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

  // (tùy chọn) Apply color scheme
  useEffect(() => {
    document.documentElement.setAttribute("data-color-scheme", colorScheme)
    localStorage.setItem(STORAGE_KEYS.color, colorScheme)
  }, [colorScheme])

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsedState((v) => !v)
  }, [])
  const setSidebarCollapsed = useCallback((v: boolean) => setSidebarCollapsedState(v), [])

  const setColorScheme = useCallback((m: ColorScheme) => setColorSchemeState(m), [])

  const value = useMemo(
    () => ({ sidebarCollapsed, toggleSidebar, setSidebarCollapsed, colorScheme, setColorScheme }),
    [sidebarCollapsed, toggleSidebar, setSidebarCollapsed, colorScheme, setColorScheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}
