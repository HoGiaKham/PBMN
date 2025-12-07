"use client"

import { memo, useMemo, useRef } from "react"
import { useFormContext } from "react-hook-form"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { ShippingConfigSelector } from "./ShippingConfigSelector"
import { GHNConfigSection, GHTKConfigSection, VTPConfigSection } from "./provider-configs"
import type { IntegrationConfig } from "@/features/integration-config"
import type { ProviderMappingResult } from "@/features/address"

interface ShippingConfigSectionProps {
	configs: IntegrationConfig[]
	isLoading: boolean
	providerMappings: Record<string, ProviderMappingResult>
	isCheckingMappings: boolean
	hasAddressSelected: boolean
	disabled?: boolean
}

/**
 * Component hiển thị shipping config selector với mapping status và các cấu hình (shops, serviceTypes)
 * Sử dụng react-hook-form để quản lý state
 */
export const ShippingConfigSection = memo(({
	configs,
	isLoading,
	providerMappings,
	isCheckingMappings,
	hasAddressSelected,
	disabled = false,
}: ShippingConfigSectionProps) => {
	const { watch, setValue, formState: { errors } } = useFormContext<OrderFormSchema>()
	
	const shippingConfigId = watch("shippingConfigId")
	const prevConfigIdRef = useRef<string | null>(null)

	// Tìm config đã chọn
	const selectedConfig = useMemo(() => {
		return configs.find(c => c.id === shippingConfigId) || null
	}, [configs, shippingConfigId])

		const handleConfigChange = (configId: string) => {
		if (!disabled) {
			// Chỉ clear khi config thực sự thay đổi (không phải lần đầu set)
			if (prevConfigIdRef.current && prevConfigIdRef.current !== configId) {
				// Clear các giá trị cũ của providerConfig khi chọn config mới
				setValue("providerConfig.shopId", "")
				setValue("providerConfig.serviceTypeId", undefined as any)
			}
			
			// Set configId mới
			setValue("shippingConfigId", configId)
			prevConfigIdRef.current = configId
		}
	}

	return (
		<div className="border-b border-line p-2.5 bg-slate-50 rounded-tr-md space-y-4">
			<ShippingConfigSelector
				configs={configs}
				selectedConfigId={shippingConfigId || null}
				onSelectConfig={handleConfigChange}
				isLoading={isLoading}
				providerMappings={providerMappings}
				isCheckingMappings={isCheckingMappings}
				hasAddressSelected={hasAddressSelected}
				disabled={disabled}
			/>

			{errors.shippingConfigId && (
				<p className="text-xs text-red-600">{errors.shippingConfigId.message}</p>
			)}

			{/* Provider-specific Configuration */}
			{selectedConfig?.provider === IntegrationProvider.GHN && (
				<GHNConfigSection selectedConfig={selectedConfig} disabled={disabled} />
			)}
			{selectedConfig?.provider === IntegrationProvider.GHTK && (
				<GHTKConfigSection selectedConfig={selectedConfig} disabled={disabled} />
			)}
			{selectedConfig?.provider === IntegrationProvider.VIETTEL_POST && (
				<VTPConfigSection selectedConfig={selectedConfig} disabled={disabled} />
			)}
		</div>
	)
})

ShippingConfigSection.displayName = "ShippingConfigSection"

