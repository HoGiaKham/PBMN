"use client"

import type { AddressDistrict, AddressProvince, AddressWard } from "@/features/address"
import { getDistricts, getProvinces, getWards } from "@/features/address/services/address.service"
import { queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import {
  ADDRESSES_PROVINCES_KEY,
  ADDRESSES_DISTRICTS_KEY,
  ADDRESSES_WARDS_KEY,
} from "@/lib/constants/query-key"
import { useEffect } from "react"

interface UseLocationDataOptions {
  /** Có sử dụng structured address hay không */
  enabled?: boolean
  /** Province ID hiện tại (để fetch districts) */
  provinceId?: string
  /** District ID hiện tại (để fetch wards) */
  districtId?: string
  /** Callback khi province thay đổi - để reset district/ward trong form */
  onProvinceChange?: () => void
  /** Callback khi district thay đổi - để reset ward trong form */
  onDistrictChange?: () => void
}

/**
 * Hook để quản lý location data (provinces, districts, wards)
 * Tự động fetch dữ liệu dựa trên provinceId và districtId
 * Sử dụng React Query để tối ưu caching và refetching
 */
export function useLocationData({
  enabled = true,
  provinceId,
  districtId,
  onProvinceChange,
  onDistrictChange,
}: UseLocationDataOptions = {}) {
  // Fetch provinces
  const { data: provincesData, isLoading: isProvincesLoading } = useQuery({
    queryKey: [ADDRESSES_PROVINCES_KEY],
    queryFn: async () => {
      const result = await getProvinces({ limit: 1000 })
      return result.data as AddressProvince[]
    },
    enabled: enabled,
    staleTime: 1000 * 60 * 60, // Cache 1 hour (address data rarely changes)
    ...queryClientParams,
  })

  // Fetch districts when provinceId is available
  const { data: districtsData, isLoading: isDistrictsLoading } = useQuery({
    queryKey: [ADDRESSES_DISTRICTS_KEY, provinceId],
    queryFn: async () => {
      if (!provinceId) return []
      const result = await getDistricts({ provinceId, limit: 1000 })
      return result.data as AddressDistrict[]
    },
    enabled: enabled && !!provinceId,
    staleTime: 1000 * 60 * 60, // Cache 1 hour
    ...queryClientParams,
  })

  // Fetch wards when districtId is available
  const { data: wardsData, isLoading: isWardsLoading } = useQuery({
    queryKey: [ADDRESSES_WARDS_KEY, districtId],
    queryFn: async () => {
      if (!districtId) return []
      const result = await getWards({ districtId, limit: 1000 })
      return result.data as AddressWard[]
    },
    enabled: enabled && !!districtId,
    staleTime: 1000 * 60 * 60, // Cache 1 hour
    ...queryClientParams,
  })

  // Handle callbacks when province/district changes
  useEffect(() => {
    if (!enabled || !provinceId) {
      onProvinceChange?.()
    }
  }, [enabled, provinceId, onProvinceChange])

  useEffect(() => {
    if (!enabled || !districtId) {
      onDistrictChange?.()
    }
  }, [enabled, districtId, onDistrictChange])

  return {
    provinces: provincesData || [],
    districts: districtsData || [],
    wards: wardsData || [],
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
  }
}
