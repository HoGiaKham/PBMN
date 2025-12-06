"use client"

import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { IntegrationConfig } from "@/features/integration-config"

interface VTPConfigSectionProps {
	selectedConfig: IntegrationConfig | null
	disabled?: boolean
}

/**
 * ViettelPost-specific configuration section cho order form
 * Chọn inventory (kho/bưu cục)
 */
const VTPConfigSection = memo(({ selectedConfig, disabled = false }: VTPConfigSectionProps) => {
	const { watch, setValue, formState: { errors } } = useFormContext<OrderFormSchema>()
	const { inventories, loading: loadingInventories } = useProviderConfig(selectedConfig)

	const inventoryId = watch("providerConfig.shopId") // Dùng shopId để lưu inventoryId

	// Auto-select first inventory khi load xong
	useEffect(() => {
		if (inventories.length > 0 && !inventoryId && !disabled) {
			setValue("providerConfig.shopId", inventories[0].id)
		}
	}, [inventories, inventoryId, setValue, disabled])

	return (
		<div className="space-y-3">
			{/* Inventory Selection */}
			{inventories.length > 0 && (
				<div className="space-y-2">
					<label className="text-xs font-semibold text-slate-600">Kho/Bưu cục</label>
					{loadingInventories ? (
						<div className="h-10 bg-slate-200 rounded animate-pulse" />
					) : (
						<DefaultSelectDropdown
							options={inventories}
							value={inventoryId || null}
							onChange={(opt) => !disabled && setValue("providerConfig.shopId", opt?.id || "")}
							getLabel={(opt) => opt.name}
							getValue={(opt) => opt.id}
							placeholder="Chọn kho/bưu cục"
							buttonClassName="!py-1.5 !text-xs"
							disabled={loadingInventories || disabled}
							allowClear
						/>
					)}
					{errors.providerConfig?.shopId && (
						<p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
					)}
				</div>
			)}
		</div>
	)
})

VTPConfigSection.displayName = "VTPConfigSection"

export default VTPConfigSection

