// "use client"

// import { useAddressMapping } from "@/components/common/order-shipment/hooks/useAddressMapping"
// import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
// import type { IntegrationConfig } from "@/features/integration-config"
// import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
// import { useMemo } from "react"

// interface UseShippingConfigOptions {
//   configs: IntegrationConfig[]
//   selectedConfigId: string | null
//   onSelectConfig: (configId: string) => void
//   orderProvinceId: string | null
//   orderDistrictId: string | null
//   orderWardId: string | null
//   onAddressMappingChange?: (field: "provinceId" | "districtId" | "wardId", internalId: string, providerAddressId: string) => void
// }

// /**
//  * Hook để quản lý shipping config và address mapping
//  */
// export function useShippingConfig({
//   configs,
//   selectedConfigId,
//   onSelectConfig,
//   orderProvinceId,
//   orderDistrictId,
//   orderWardId,
//   onAddressMappingChange,
// }: UseShippingConfigOptions) {
//   const selectedConfig = useMemo(
//     () => configs.find((c) => c.id === selectedConfigId) || null,
//     [configs, selectedConfigId]
//   )

//   const provider = selectedConfig?.provider as IntegrationProvider | null

//   // Address mapping hook
//   const {
//     mappedProvinces,
//     mappedDistricts,
//     mappedWards,
//     loadingMappings,
//     loadDistrictsForProvince,
//     loadWardsForDistrict,
//   } = useAddressMapping({
//     provider,
//     orderProvinceId,
//     orderDistrictId,
//     orderWardId,
//     onAutoSelect: onAddressMappingChange,
//   })

//   // Provider config hook
//   const { data: providerConfig, loading: loadingProviderConfig } = useProviderConfig(selectedConfig)

//   return {
//     selectedConfig,
//     provider,
//     providerConfig,
//     loadingProviderConfig,
//     mappedProvinces,
//     mappedDistricts,
//     mappedWards,
//     loadingMappings,
//     loadDistrictsForProvince,
//     loadWardsForDistrict,
//   }
// }

