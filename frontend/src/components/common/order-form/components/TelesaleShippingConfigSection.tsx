"use client"

import { memo, useMemo } from "react"
import { ShippingConfigSelector } from "./ShippingConfigSelector"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { IntegrationConfig } from "@/features/integration-config"
import type { ProviderMappingResult } from "@/features/address"

interface TelesaleShippingConfigSectionProps {
	configs: IntegrationConfig[]
	selectedConfigId: string | null
	onSelectConfig: (configId: string) => void
	isLoading: boolean
	providerMappings: Record<string, ProviderMappingResult>
	isCheckingMappings: boolean
	hasAddressSelected: boolean
	selectedShopId: string | null
	selectedServiceTypeId: number | null
	onSelectShop: (shopId: string | null) => void
	onSelectServiceType: (serviceTypeId: number | null) => void
}

/**
 * Component hiển thị shipping config selector với mapping status và các cấu hình (shops, serviceTypes)
 */
export const TelesaleShippingConfigSection = memo(({
	configs,
	selectedConfigId,
	onSelectConfig,
	isLoading,
	providerMappings,
	isCheckingMappings,
	hasAddressSelected,
	selectedShopId,
	selectedServiceTypeId,
	onSelectShop,
	onSelectServiceType,
}: TelesaleShippingConfigSectionProps) => {
	// Tìm config đã chọn
	const selectedConfig = useMemo(() => {
		return configs.find(c => c.id === selectedConfigId) || null
	}, [configs, selectedConfigId])

	// Load provider config khi có config được chọn
	const { shops, serviceTypes, loading: isLoadingProviderConfig } = useProviderConfig(selectedConfig)

	// Reset shop và serviceType khi config thay đổi
	const handleConfigChange = (configId: string) => {
		onSelectConfig(configId)
		// Reset shop và serviceType khi đổi config
		onSelectShop(null)
		onSelectServiceType(null)
	}

	return (
		<div className="border-b border-line p-4 bg-slate-50 rounded-tr-md space-y-4">
			<ShippingConfigSelector
				configs={configs}
				selectedConfigId={selectedConfigId}
				onSelectConfig={handleConfigChange}
				isLoading={isLoading}
				providerMappings={providerMappings}
				isCheckingMappings={isCheckingMappings}
				hasAddressSelected={hasAddressSelected}
			/>

			{/* Hiển thị shops và serviceTypes khi đã chọn config */}
			{selectedConfigId && selectedConfig && (
				<div className="grid grid-cols-2 gap-4">
					{/* Shop selector */}
					{shops.length > 0 && (
						<div className="space-y-2">
							<label className="text-xs font-semibold text-slate-600">
								Cửa hàng / Kho
							</label>
							<DefaultSelectDropdown
								options={shops}
								value={selectedShopId || null}
								onChange={(shop) => onSelectShop(shop?.id || null)}
								getLabel={(shop) => shop.name || shop.id}
								getValue={(shop) => shop.id}
								placeholder="Chọn cửa hàng/kho"
								label="Chọn cửa hàng (kho)"
								disabled={isLoadingProviderConfig}
								allowClear
							/>
						</div>
					)}

					{/* Service Type selector */}
					{serviceTypes.length > 0 && (
						<div className="space-y-2">
							<label className="text-xs font-semibold text-slate-600">
								Loại dịch vụ
							</label>
							<DefaultSelectDropdown
								options={serviceTypes}
								value={serviceTypes.find(st => st.id === selectedServiceTypeId) || null}
								onChange={(st) => onSelectServiceType(st?.id || null)}
								getLabel={(st) => st.name || st.description || `Service ${st.id}`}
								getValue={(st) => st.id}
								placeholder="Chọn loại dịch vụ"
								disabled={isLoadingProviderConfig}
								allowClear
							/>
						</div>
					)}
				</div>
			)}
		</div>
	)
})

TelesaleShippingConfigSection.displayName = "TelesaleShippingConfigSection"
