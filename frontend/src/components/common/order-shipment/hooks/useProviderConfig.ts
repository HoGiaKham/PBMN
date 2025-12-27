"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchProviderConfig } from "@/features/integration-config"
import type { IntegrationConfig } from "@/features/integration-config"
import { PROVIDER_CONFIG_KEY } from "@/lib/constants/query-key"

/**
 * Provider config structure từ backend gateway
 */
export interface ProviderConfigData {
  shops?: Array<{
    id: string
    name: string
    phone?: string
    address?: string
    wardId?: string
    districtId?: string
    provinceId?: string
    status?: number
  }>
  serviceTypes?: Array<{
    id: number
    name: string
    description?: string
  }>
  message?: string
}

/**
 * Hook để fetch provider-specific config (shops, serviceTypes, etc)
 * Cached với React Query - 10 phút
 */
export function useProviderConfig(config: IntegrationConfig | null) {
  const { data, isLoading, error } = useQuery({
    queryKey: [PROVIDER_CONFIG_KEY, config?.id, config?.provider],
    queryFn: async () => {
      if (!config) return null

      const result = await fetchProviderConfig({
        provider: config.provider,
        configId: config.id,
        token: config.config?.token || "",
      })

      return result
    },
    enabled: !!config,
    staleTime: 1000 * 60 * 10, // Cache 10 phút
    gcTime: 1000 * 60 * 15, // Keep in memory 15 phút
  })

  return {
    data: data || null,
    loading: isLoading,
    error: error?.message || null,
    // Helper getters
    shops: data?.shops || [], // GHN: shops
    inventories: data?.shops || [], // ViettelPost: inventories (alias cho shops)
    serviceTypes: data?.serviceTypes || [],
    message: data?.message,
  }
}
