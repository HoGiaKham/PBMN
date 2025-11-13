"use client"

import {
  getActiveTableConfig,
  getAllowedConfigs,
  setActiveTableConfig,
} from "@/features/table-config/services/table-config-service"
import type { TableConfig, TableConfigWithColumnMetas } from "@/features/table-config/types"
import { TableConfigSourceEnum } from "@/features/table-config/types"
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

type Ctx = {
  loading: boolean
  error: string | null
  /** Config đang được chọn để render cho tab hiện tại */
  activeConfig: TableConfigWithColumnMetas | null
  /** Danh sách config được phép chọn ở tab hiện tại */
  allowedConfigs: TableConfig[]
  /** Đổi config đang active (API PUT) rồi refetch lại */
  changeActiveConfig: (configId: string) => Promise<void>
  /** Refetch thủ công (getActive + getAllowed) */
  refetch: () => Promise<void>
}

const DefaultCtx: Ctx = {
  loading: true,
  error: null,
  activeConfig: null,
  allowedConfigs: [],
  changeActiveConfig: async () => {},
  refetch: async () => {},
}

const ActiveCfgCtx = createContext<Ctx>(DefaultCtx)

type ProviderProps = {
  /** Tab hiện tại (campaigns | adsets | ads) */
  tab: TableConfigSourceEnum
  children: React.ReactNode
}

export function ActiveTableConfigProvider({ tab, children }: ProviderProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeConfig, setActiveConfig] = useState<TableConfigWithColumnMetas | null>(null)
  const [allowedConfigs, setAllowedConfigs] = useState<TableConfig[]>([])

  const refetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Lưu ý: các API ở backend nên đọc scope theo tab hiện tại (qua query/ctx/server session).
      // Nếu cần truyền scope qua query, bạn có thể sửa service để nhận param.
      const [active, allowed] = await Promise.all([
        getActiveTableConfig({ source: tab }), // GET /table-config/active
        getAllowedConfigs({ source: tab }), // GET /table-config/configs/allowed
      ])
      setActiveConfig(active ?? null)
      setAllowedConfigs(Array.isArray(allowed) ? allowed : [])
    } catch (e: any) {
      setError(e?.message ?? "Không thể tải cấu hình đang dùng")
    } finally {
      setLoading(false)
    }
  }, [tab])

  // Refetch khi MOUNT và mỗi khi đổi tab
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setLoading(true)
        setError(null)
        const [active, allowed] = await Promise.all([
          getActiveTableConfig({ source: tab }),
          getAllowedConfigs({ source: tab }),
        ])
        if (cancelled) return
        setActiveConfig(active ?? null)
        setAllowedConfigs(Array.isArray(allowed) ? allowed : [])
      } catch (e: any) {
        if (cancelled) return
        setError(e?.message ?? "Không thể tải cấu hình đang dùng")
      } finally {
        if (cancelled) return
        setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [tab])

  const changeActiveConfig = useCallback(
    async (configId: string) => {
      await setActiveTableConfig(configId, tab) // PUT /table-config/active
      await refetch()
    },
    [refetch, tab],
  )

  const value = useMemo<Ctx>(
    () => ({
      loading,
      error,
      activeConfig,
      allowedConfigs,
      changeActiveConfig,
      refetch,
    }),
    [loading, error, activeConfig, allowedConfigs, changeActiveConfig, refetch],
  )

  return <ActiveCfgCtx.Provider value={value}>{children}</ActiveCfgCtx.Provider>
}

export function useActiveTableConfig() {
  return useContext(ActiveCfgCtx)
}
