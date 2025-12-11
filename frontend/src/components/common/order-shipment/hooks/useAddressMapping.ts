"use client"

import { useState, useEffect } from "react"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { getMappedProvinces, getMappedDistricts, getMappedWards } from "@/features/address"
import type { MappedAddressCache } from "@/features/address"

interface UseAddressMappingOptions {
  provider: IntegrationProvider | null
  orderProvinceId: string | null
  orderDistrictId: string | null
  orderWardId: string | null
  onAutoSelect?: (
    field: "provinceId" | "districtId" | "wardId",
    internalId: string,
    providerAddressId: string,
  ) => void
}

/**
 * Hook để load và quản lý address mappings
 */
export function useAddressMapping({
  provider,
  orderProvinceId,
  orderDistrictId,
  orderWardId,
  onAutoSelect,
}: UseAddressMappingOptions) {
  const [mappedProvinces, setMappedProvinces] = useState<MappedAddressCache[]>([])
  const [mappedDistricts, setMappedDistricts] = useState<MappedAddressCache[]>([])
  const [mappedWards, setMappedWards] = useState<MappedAddressCache[]>([])
  const [loadingMappings, setLoadingMappings] = useState(false)

  // Load all mappings sequentially khi provider thay đổi
  useEffect(() => {
    if (!provider) {
      setMappedProvinces([])
      setMappedDistricts([])
      setMappedWards([])
      return
    }

    const loadAllMappings = async () => {
      setLoadingMappings(true)
      try {
        // 1. Load provinces
        const provinceMappingsMap = await getMappedProvinces(provider)
        const mappedProvs = Object.values(provinceMappingsMap)
        setMappedProvinces(mappedProvs)

        // 2. Auto-load districts if orderProvinceId exists
        if (orderProvinceId && mappedProvs.length > 0) {
          const matchedProvince = provinceMappingsMap[orderProvinceId]
          if (matchedProvince) {
            onAutoSelect?.(
              "provinceId",
              matchedProvince.internalId,
              matchedProvince.providerAddressId,
            )

            const districtMappingsMap = await getMappedDistricts(provider, orderProvinceId)
            const mappedDists = Object.values(districtMappingsMap)
            setMappedDistricts(mappedDists)

            // 3. Auto-load wards if orderDistrictId exists
            if (orderDistrictId && mappedDists.length > 0) {
              const matchedDistrict = mappedDists.find((d) => d.internalId === orderDistrictId)
              if (matchedDistrict) {
                onAutoSelect?.(
                  "districtId",
                  matchedDistrict.internalId,
                  matchedDistrict.providerAddressId,
                )

                const wardMappingsMap = await getMappedWards(provider, orderDistrictId)
                const mappedWds = Object.values(wardMappingsMap)
                setMappedWards(mappedWds)

                // Auto-select ward
                if (orderWardId && mappedWds.length > 0) {
                  const matchedWard = mappedWds.find((w) => w.internalId === orderWardId)
                  if (matchedWard) {
                    onAutoSelect?.("wardId", matchedWard.internalId, matchedWard.providerAddressId)
                  }
                }
              }
            }
          }
        }
      } catch (error) {
        console.error("Error loading address mappings:", error)
      } finally {
        setLoadingMappings(false)
      }
    }

    loadAllMappings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider, orderProvinceId, orderDistrictId, orderWardId])

  /**
   * Load districts cho một province cụ thể
   */
  const loadDistrictsForProvince = async (internalProvinceId: string) => {
    if (!provider) return

    try {
      const districtMappingsMap = await getMappedDistricts(provider, internalProvinceId)
      const mappedDists = Object.values(districtMappingsMap)
      setMappedDistricts(mappedDists)
      setMappedWards([])
    } catch (error) {
      console.error("Error loading districts:", error)
      setMappedDistricts([])
    }
  }

  /**
   * Load wards cho một district cụ thể
   */
  const loadWardsForDistrict = async (internalDistrictId: string) => {
    if (!provider) return

    try {
      const wardMappingsMap = await getMappedWards(provider, internalDistrictId)
      const mappedWds = Object.values(wardMappingsMap)
      setMappedWards(mappedWds)
    } catch (error) {
      console.error("Error loading wards:", error)
      setMappedWards([])
    }
  }

  return {
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
  }
}
