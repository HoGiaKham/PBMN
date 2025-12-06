"use client"

import { memo, useMemo, useEffect } from "react"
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

	// Tìm config đã chọn
	const selectedConfig = useMemo(() => {
		return configs.find(c => c.id === shippingConfigId) || null
	}, [configs, shippingConfigId])

	// Reset providerConfig khi configId thay đổi
	useEffect(() => {
		if (shippingConfigId && selectedConfig && !disabled) {
			// Reset providerConfig về default values khi chọn config mới
			setValue("providerConfig.shopId", "")
			
			// Set default serviceTypeId based on provider
			const defaultServiceTypeId = selectedConfig.provider === IntegrationProvider.GHN ? 2 : 2
			setValue("providerConfig.serviceTypeId", defaultServiceTypeId)
		}
	}, [shippingConfigId, selectedConfig, setValue, disabled])

	const handleConfigChange = (configId: string) => {
		if (!disabled) {
			setValue("shippingConfigId", configId)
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

